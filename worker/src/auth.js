import { Hono } from 'hono';
import { verifyPassword, hashPassword, randomToken, sha256, normPhone, nowIso } from './util.js';
import { sendEmail } from './email.js';
import { contentVersion } from './cache.js';

const SESSION_TTL = 60 * 60 * 24 * 30; // 30 дней
const RESET_TTL = 60 * 30;             // 30 минут

// Профиль + роли + права одним пакетом (1 обращение к D1 вместо 4–5) и с коротким кэшем в памяти изолята.
// Ключ кэша включает версию контента: любое изменение ролей/пользователей из админки поднимает версию (см. cache.js),
// а своя смена пароля сбрасывает запись сразу. TTL 60 с — запасной предел для прямых правок БД.
const USER_TTL_MS = 60_000;
const userMemo = new Map();
export const forgetUser = (uid) => { for (const k of userMemo.keys()) if (k.startsWith(`${uid}|`)) userMemo.delete(k); };

export async function loadUser(env, uid) {
  const cv = await contentVersion(env);
  const mk = `${uid}|${cv}`;
  let raw = userMemo.get(mk);
  if (!raw || raw.exp < Date.now()) {
    const now = nowIso();
    const [ur, rr, pr, ar] = await env.DB.batch([
      env.DB.prepare('SELECT id, login, phone, email, full_name, birth_date, is_owner, active, account_expires_at, must_change_password FROM users WHERE id=?').bind(uid),
      env.DB.prepare(`SELECT r.id, r.section, r.code, r.title, ur.expires_at FROM user_roles ur JOIN roles r ON r.id=ur.role_id
        WHERE ur.user_id=? AND (ur.expires_at IS NULL OR ur.expires_at > ?)`).bind(uid, now),
      env.DB.prepare(`SELECT DISTINCT rp.perm FROM user_roles ur JOIN role_permissions rp ON rp.role_id=ur.role_id
        WHERE ur.user_id=? AND (ur.expires_at IS NULL OR ur.expires_at > ?)`).bind(uid, now),
      env.DB.prepare('SELECT COUNT(*) n FROM assignments WHERE user_id=?').bind(uid),
    ]);
    raw = { u: ur.results[0] || null, roles: rr.results, perms: pr.results.map((r) => r.perm), asg: ar.results[0]?.n || 0, exp: Date.now() + USER_TTL_MS };
    if (userMemo.size > 500) userMemo.clear();
    userMemo.set(mk, raw);
  }
  const u = raw.u;
  if (!u || !u.active) return null;
  if (u.account_expires_at && Date.parse(u.account_expires_at) < Date.now()) return null;
  const perms = new Set(raw.perms);
  if (u.is_owner) perms.add('*');
  const roles = raw.roles.filter((r) => !r.expires_at || Date.parse(r.expires_at) > Date.now());
  const sections = new Set(roles.map((r) => r.section));
  if (raw.asg) sections.add('football');
  if (perms.has('*')) ['metro', 'football', 'admin'].forEach((s) => sections.add(s));
  if ([...perms].some((p) => p.startsWith('admin.') || p.endsWith('.edit'))) sections.add('admin');
  return { ...u, roles, perms, sections };
}

export const can = (user, perm) => !!user && (user.perms.has('*') || user.perms.has(perm));

export function requireAuth() {
  return async (c, next) => {
    const h = c.req.header('Authorization') || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!token) return c.json({ error: 'Требуется вход' }, 401);
    const sess = await c.env.KV.get('s:' + (await sha256(token)), 'json');
    if (!sess) return c.json({ error: 'Сессия истекла, войдите снова' }, 401);
    const user = await loadUser(c.env, sess.uid);
    if (!user) return c.json({ error: 'Учётная запись недоступна' }, 401);
    c.set('user', user);
    c.set('token', token);
    await next();
  };
}

export function requirePerm(...perms) {
  return async (c, next) => {
    const u = c.get('user');
    if (!perms.some((p) => can(u, p))) return c.json({ error: 'Недостаточно прав' }, 403);
    await next();
  };
}

export const publicUser = (u) => ({
  id: u.id, login: u.login, phone: u.phone, email: u.email, full_name: u.full_name, is_owner: !!u.is_owner,
  must_change_password: !!u.must_change_password,
  roles: u.roles, perms: [...u.perms], sections: [...u.sections],
});

async function findByLogin(env, login) {
  const l = String(login || '').trim();
  const phone = normPhone(l);
  return env.DB.prepare('SELECT * FROM users WHERE login=? COLLATE NOCASE OR (phone IS NOT NULL AND phone=?) OR (email IS NOT NULL AND email=? COLLATE NOCASE) LIMIT 1')
    .bind(l, phone, l.toLowerCase()).first();
}

// Лимиты считаем в KV. Для входа чтение — на каждую попытку, запись — только при ошибке (успешные входы не пишут в KV
// и не копят счётчик: 25 человек с одного адреса офиса/ТСЖ могут войти разом, лимит 1000 записей в сутки не тратится).
async function rateCheck(env, key, limit) {
  return Number((await env.KV.get('rl:' + key)) || 0) < limit;
}
async function rateHit(env, key, windowSec) {
  const k = 'rl:' + key;
  const n = Number((await env.KV.get(k)) || 0);
  await env.KV.put(k, String(n + 1), { expirationTtl: Math.max(windowSec, 60) });
}
async function rateLimit(env, key, limit, windowSec) {
  if (!(await rateCheck(env, key, limit))) return false;
  await rateHit(env, key, windowSec);
  return true;
}

const passwordProblem = (p) => (String(p || '').length < 8 ? 'Пароль должен быть не короче 8 символов' : null);

export const authRoutes = new Hono();

authRoutes.post('/login', async (c) => {
  const { login, password } = await c.req.json().catch(() => ({}));
  const ip = c.req.header('CF-Connecting-IP') || 'local';
  if (!(await rateCheck(c.env, 'login:' + ip, 30))) return c.json({ error: 'Слишком много неудачных попыток. Подождите 10 минут.' }, 429);
  const row = await findByLogin(c.env, login);
  if (!row || !(await verifyPassword(String(password || ''), row.password_hash))) {
    await rateHit(c.env, 'login:' + ip, 600);
    return c.json({ error: 'Неверный логин или пароль. Проверьте раскладку или воспользуйтесь «Забыли пароль?».' }, 401);
  }
  const user = await loadUser(c.env, row.id);
  if (!user) return c.json({ error: 'Учётная запись отключена или срок её действия истёк. Обратитесь к администратору.' }, 403);
  const token = randomToken();
  await c.env.KV.put('s:' + (await sha256(token)), JSON.stringify({ uid: row.id, at: nowIso() }), { expirationTtl: SESSION_TTL });
  return c.json({ token, user: publicUser(user) });
});

authRoutes.post('/logout', requireAuth(), async (c) => {
  await c.env.KV.delete('s:' + (await sha256(c.get('token'))));
  return c.json({ ok: true });
});

authRoutes.get('/me', requireAuth(), (c) => c.json({ user: publicUser(c.get('user')) }));

authRoutes.post('/change-password', requireAuth(), async (c) => {
  const { old_password, new_password, confirm } = await c.req.json();
  const u = c.get('user');
  const row = await c.env.DB.prepare('SELECT password_hash FROM users WHERE id=?').bind(u.id).first();
  if (!(await verifyPassword(String(old_password || ''), row.password_hash))) return c.json({ error: 'Старый пароль указан неверно' }, 400);
  if (new_password !== confirm) return c.json({ error: 'Новый пароль и подтверждение не совпадают' }, 400);
  const p = passwordProblem(new_password); if (p) return c.json({ error: p }, 400);
  await c.env.DB.prepare('UPDATE users SET password_hash=?, must_change_password=0, updated_at=? WHERE id=?').bind(await hashPassword(new_password), nowIso(), u.id).run();
  forgetUser(u.id);
  return c.json({ ok: true });
});

// Восстановление пароля по e-mail. Ответ всегда одинаковый, чтобы не раскрывать наличие учётки.
authRoutes.post('/forgot', async (c) => {
  const { login } = await c.req.json().catch(() => ({}));
  const ip = c.req.header('CF-Connecting-IP') || 'local';
  const generic = { ok: true, message: 'Если к учётной записи привязана почта, мы отправили на неё ссылку для восстановления. Если почты нет — обратитесь к администратору.' };
  if (!(await rateLimit(c.env, 'forgot:' + ip, 5, 3600))) return c.json({ error: 'Слишком много запросов. Попробуйте через час.' }, 429);
  const row = await findByLogin(c.env, login);
  if (!row || !row.email || !row.active) return c.json(generic);
  if (!(await rateLimit(c.env, 'forgot-u:' + row.id, 3, 3600))) return c.json(generic);
  const token = randomToken(24);
  await c.env.KV.put('r:' + (await sha256(token)), String(row.id), { expirationTtl: RESET_TTL });
  const base = (c.env.FRONTEND_URL || '').replace(/\/$/, '');
  const link = `${base}/#/reset/${token}`;
  await sendEmail(c.env, {
    to: row.email,
    subject: 'Учебный центр: восстановление пароля',
    text: `Здравствуйте, ${row.full_name}!\n\nЧтобы задать новый пароль, откройте ссылку (действует 30 минут):\n${link}\n\nЕсли вы не запрашивали восстановление, просто проигнорируйте письмо.`,
  });
  return c.json(generic);
});

authRoutes.post('/reset', async (c) => {
  const { token, new_password, confirm } = await c.req.json().catch(() => ({}));
  const key = 'r:' + (await sha256(String(token || '')));
  const uid = await c.env.KV.get(key);
  if (!uid) return c.json({ error: 'Ссылка недействительна или устарела. Запросите восстановление ещё раз.' }, 400);
  if (new_password !== confirm) return c.json({ error: 'Пароли не совпадают' }, 400);
  const p = passwordProblem(new_password); if (p) return c.json({ error: p }, 400);
  await c.env.DB.prepare('UPDATE users SET password_hash=?, must_change_password=0, updated_at=? WHERE id=?').bind(await hashPassword(new_password), nowIso(), Number(uid)).run();
  await c.env.KV.delete(key);
  return c.json({ ok: true });
});
