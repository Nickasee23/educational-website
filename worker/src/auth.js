import { Hono } from 'hono';
import { verifyPassword, hashPassword, passwordProblem, randomToken, sha256, normPhone, nowIso } from './util.js';
import { contentVersion } from './cache.js';
import { kvPutSoft, kvDeleteSoft, kvGetSoft } from './kvsafe.js';

const SESSION_TTL = 60 * 60 * 24 * 30; // 30 дней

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
      env.DB.prepare(`SELECT id, login, phone, email, full_name, birth_date, is_owner, active, account_expires_at, must_change_password,
        first_name, position, org, city, about, avatar_media_id, prefs, sessions_valid_after FROM users WHERE id=?`).bind(uid),
      env.DB.prepare(`SELECT r.id, r.section, r.code, r.title, ur.expires_at FROM user_roles ur JOIN roles r ON r.id=ur.role_id
        WHERE ur.user_id=? AND (ur.expires_at IS NULL OR ur.expires_at > ?)`).bind(uid, now),
      env.DB.prepare(`SELECT DISTINCT rp.perm FROM user_roles ur JOIN role_permissions rp ON rp.role_id=ur.role_id
        WHERE ur.user_id=? AND (ur.expires_at IS NULL OR ur.expires_at > ?)`).bind(uid, now),
      env.DB.prepare("SELECT (SELECT COUNT(*) FROM assignments WHERE user_id=?1) + (SELECT COUNT(*) FROM fb_perm WHERE user_id=?1 AND (ends_on IS NULL OR ends_on >= substr(?2,1,10))) n").bind(uid, now),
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

// Сессия: KV читается не чаще раза в минуту на токен (память изолята) — меньше чтений KV (лимит 100 000 в сутки).
// Записей в KV проверка сессии не делает вовсе. Выход удаляет ключ в KV и запись в памяти.
const SESS_MEMO_MS = 60_000;
const sessMemo = new Map();
async function readSession(env, token) {
  const k = await sha256(token);
  const m = sessMemo.get(k);
  if (m && m.exp > Date.now()) return m.sess;
  const sess = await env.KV.get('s:' + k, 'json');
  if (sessMemo.size > 2000) sessMemo.clear();
  if (sess) sessMemo.set(k, { sess, exp: Date.now() + SESS_MEMO_MS });
  return sess;
}

export function requireAuth() {
  return async (c, next) => {
    const h = c.req.header('Authorization') || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : null;
    if (!token) return c.json({ error: 'Требуется вход' }, 401);
    const sess = await readSession(c.env, token);
    if (!sess) return c.json({ error: 'Сессия истекла, войдите снова' }, 401);
    const user = await loadUser(c.env, sess.uid);
    if (!user) return c.json({ error: 'Учётная запись недоступна' }, 401);
    // После сброса пароля главным администратором все прежние сессии недействительны (sessions_valid_after)
    if (user.sessions_valid_after && !(sess.at && Date.parse(sess.at) >= Date.parse(user.sessions_valid_after))) return c.json({ error: 'Сессия истекла, войдите снова' }, 401);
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
  first_name: u.first_name, position: u.position, org: u.org, city: u.city, about: u.about, birth_date: u.birth_date, avatar_media_id: u.avatar_media_id,
  prefs: (() => { try { return JSON.parse(u.prefs || '{}'); } catch { return {}; } })(),
  roles: u.roles.map((r) => ({ id: r.id, section: r.section, code: r.code, title: r.title, expires_at: r.expires_at })), perms: [...u.perms], sections: [...u.sections],
});

async function findByLogin(env, login) {
  const l = String(login || '').trim();
  const phone = normPhone(l);
  return env.DB.prepare('SELECT * FROM users WHERE login=? COLLATE NOCASE OR (phone IS NOT NULL AND phone=?) OR (email IS NOT NULL AND email=? COLLATE NOCASE) LIMIT 1')
    .bind(l, phone, l.toLowerCase()).first();
}

// Лимиты считаем в KV. Для входа чтение — на каждую попытку, запись — только при ошибке (успешные входы не пишут в KV
// и не копят счётчик: 25 человек с одного адреса офиса/ТСЖ могут войти разом, лимит 1000 записей в сутки не тратится).
// Если KV недоступен (лимит), счётчики не работают, но вход и восстановление не ломаются (ошибка KV не даёт 500).
async function rateCheck(env, key, limit) {
  return Number((await kvGetSoft(env, 'rl:' + key)) || 0) < limit;
}
async function rateHit(env, key, windowSec) {
  const k = 'rl:' + key;
  const n = Number((await kvGetSoft(env, k)) || 0);
  await kvPutSoft(env, k, String(n + 1), { expirationTtl: Math.max(windowSec, 60) });
}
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
  const k = await sha256(c.get('token'));
  sessMemo.delete(k);
  await kvDeleteSoft(c.env, 's:' + k); // не получилось удалить — сессия сама истечёт; локально пользователь всё равно выходит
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

// Восстановление пароля БЕЗ почты. Человек оставляет запрос; видеть запросы и задавать временный пароль может только главный
// администратор (см. /api/admin/password-requests). Ответ ВСЕГДА одинаковый — есть такая учётная запись или нет.
// Частота ограничена через D1 (без записей в KV): не больше 5 запросов в час с одного адреса (хранится только хэш адреса).
const RESET_PER_HOUR = 5;
authRoutes.post('/forgot', async (c) => {
  const b = await c.req.json().catch(() => ({}));
  const generic = { ok: true, message: 'Запрос принят' };
  const l = String(b.identifier ?? b.login ?? '').trim().slice(0, 200);
  if (!l) return c.json({ error: 'Укажите логин или номер телефона' }, 400);
  const ipHash = await sha256('reset:' + (c.req.header('CF-Connecting-IP') || 'local'));
  const now = nowIso();
  const n = (await c.env.DB.prepare('SELECT COUNT(*) n FROM reset_attempts WHERE ip_hash=? AND at>?').bind(ipHash, new Date(Date.now() - 3600e3).toISOString()).first())?.n || 0;
  if (n >= RESET_PER_HOUR) return c.json({ error: 'Слишком много запросов. Попробуйте через час или обратитесь к главному администратору лично.' }, 429);
  await c.env.DB.batch([
    c.env.DB.prepare('INSERT INTO reset_attempts (ip_hash, at) VALUES (?,?)').bind(ipHash, now),
    c.env.DB.prepare('DELETE FROM reset_attempts WHERE at<?').bind(new Date(Date.now() - 86400e3).toISOString()),
  ]);
  // Заявка создаётся всегда (и без совпадения — главный администратор видит, что ввели). Ответ одинаковый в любом случае.
  // Подача заявки пароль не меняет. Повтор с тем же идентификатором, пока заявка открыта, отсекается уникальным индексом.
  const work = (async () => {
    const phone = normPhone(l);
    const kind = phone && /^[\d\s()+-]+$/.test(l) ? 'phone' : 'login';
    const norm = kind === 'phone' ? phone : l.toLowerCase();
    const row = await findByLogin(c.env, l);
    const uid = row && row.active ? row.id : null;
    await c.env.DB.prepare('INSERT OR IGNORE INTO access_requests (identifier, ident_norm, kind, user_id, created_at) VALUES (?,?,?,?,?)').bind(l, norm, kind, uid, now).run();
  })().catch((e) => console.error('forgot', String(e?.message || e)));
  try { c.executionCtx.waitUntil(work); } catch { await work; }
  return c.json(generic);
});

// Вход по ссылке из письма отключён: письма не отправляются. Старые ссылки показывают понятное сообщение.
authRoutes.post('/reset', (c) => c.json({ error: 'Восстановление по почте отключено. Оставьте запрос на странице входа («Забыли пароль?») — главный администратор задаст временный пароль.' }, 410));

// ===== Личный кабинет: человек сам редактирует только свои личные данные =====
// Белый список полей. Роли, права, группы, логин, активность и срок аккаунта здесь не меняются — только администратором.
// Смена e-mail или телефона (ими можно входить и восстанавливать пароль) — только с текущим паролем и при уникальности.
const PROFILE_FIELDS = { full_name: 120, first_name: 60, position: 120, org: 160, city: 80, about: 1500, birth_date: 10 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

authRoutes.get('/profile', requireAuth(), (c) => c.json({ user: publicUser(c.get('user')) }));
// Личное оформление: тема, размер текста, декор — хранится в аккаунте; запись только при изменении
authRoutes.put('/prefs', requireAuth(), async (c) => {
  const u = c.get('user'); const b = await c.req.json().catch(() => ({}));
  const ok = { theme: ['light', 'dark', 'contrast', 'calm'], text: ['s', 'm', 'l', 'xl'], decor: ['off', 'low', 'normal', 'high'], motion: ['on', 'off'] };
  const prefs = {}; for (const [k, vals] of Object.entries(ok)) if (vals.includes(b[k])) prefs[k] = b[k];
  const v = JSON.stringify(prefs);
  await c.env.DB.prepare('UPDATE users SET prefs=? WHERE id=? AND prefs IS NOT ?').bind(v, u.id, v).run();
  forgetUser(u.id);
  return c.json({ prefs });
});

authRoutes.put('/profile', requireAuth(), async (c) => {
  const u = c.get('user');
  const b = await c.req.json().catch(() => ({}));
  const set = {};
  for (const [k, max] of Object.entries(PROFILE_FIELDS)) {
    if (b[k] === undefined) continue;
    const v = String(b[k] ?? '').trim();
    if (v.length > max) return c.json({ error: `Поле слишком длинное (до ${max} символов)` }, 400);
    set[k] = v || null;
  }
  if ('full_name' in set && !set.full_name) return c.json({ error: 'ФИО не может быть пустым' }, 400);
  if (set.birth_date && !/^\d{4}-\d{2}-\d{2}$/.test(set.birth_date)) return c.json({ error: 'Дата рождения в формате ГГГГ-ММ-ДД' }, 400);
  const wantsEmail = b.email !== undefined && String(b.email || '').trim().toLowerCase() !== (u.email || '');
  const wantsPhone = b.phone !== undefined && (normPhone(b.phone) || null) !== (u.phone || null);
  if (wantsEmail || wantsPhone) {
    const row = await c.env.DB.prepare('SELECT password_hash FROM users WHERE id=?').bind(u.id).first();
    if (!(await verifyPassword(String(b.current_password || ''), row.password_hash))) return c.json({ error: 'Чтобы изменить e-mail или телефон, введите текущий пароль', need_password: true }, 400);
  }
  if (wantsEmail) {
    const email = String(b.email || '').trim().toLowerCase() || null;
    if (email && !EMAIL_RE.test(email)) return c.json({ error: 'Некорректный e-mail' }, 400);
    set.email = email;
  }
  if (wantsPhone) {
    if (String(b.phone || '').trim() && !normPhone(b.phone)) return c.json({ error: 'Телефон должен быть российским номером, например +7 900 000-00-00' }, 400);
    set.phone = normPhone(b.phone) || null;
  }
  if (set.email || set.phone) {
    // e-mail и телефон уникальны среди всех учётных записей (в т.ч. как логин)
    const dup = await c.env.DB.prepare(`SELECT id FROM users WHERE id<>? AND (
        (? IS NOT NULL AND (email=? COLLATE NOCASE OR login=? COLLATE NOCASE)) OR (? IS NOT NULL AND (phone=? OR login=?)))`)
      .bind(u.id, set.email || null, set.email || null, set.email || null, set.phone || null, set.phone || null, set.phone || null).first();
    if (dup) return c.json({ error: 'Этот e-mail или телефон уже используется другой учётной записью' }, 409);
  }
  const keys = Object.keys(set);
  if (!keys.length) return c.json({ user: publicUser(u) });
  await c.env.DB.prepare(`UPDATE users SET ${keys.map((k) => `${k}=?`).join(', ')}, updated_at=? WHERE id=?`).bind(...keys.map((k) => set[k]), nowIso(), u.id).run();
  forgetUser(u.id);
  if (wantsEmail && u.email) console.log(`[profile] user ${u.id}: e-mail изменён`); // старый адрес не раскрываем в логах
  const fresh = await loadUser(c.env, u.id);
  return c.json({ user: publicUser(fresh) });
});

// Аватар: картинка уже сжата в браузере (до 512 px, WebP/JPEG). Хранится в KV (одна запись на загрузку), старый удаляется.
authRoutes.post('/profile/avatar', requireAuth(), async (c) => {
  const u = c.get('user');
  const mime = c.req.header('Content-Type') || '';
  if (!/^image\/(webp|jpeg|png)$/.test(mime)) return c.json({ error: 'Нужна картинка JPEG, PNG или WebP' }, 400);
  const buf = await c.req.arrayBuffer();
  if (buf.byteLength > 1024 * 1024) return c.json({ error: 'Аватар больше 1 МБ — выберите фото меньше' }, 413);
  const key = `m:avatar/${u.id}-${Date.now()}`;
  await c.env.KV.put(key, buf, { metadata: { mime } });
  const old = u.avatar_media_id ? await c.env.DB.prepare('SELECT id, storage_key FROM media WHERE id=? AND section=\'avatar\'').bind(u.avatar_media_id).first() : null;
  const [ins] = await c.env.DB.batch([
    c.env.DB.prepare("INSERT INTO media (storage_key, filename, mime, size, kind, visibility, section, title, created_by) VALUES (?,?,?,?,'image','private','avatar',?,?) RETURNING id")
      .bind(`kv:${key}`, `avatar-${u.id}`, mime, buf.byteLength, `Аватар ${u.id}`, u.id),
  ]);
  const mid = ins.results[0].id;
  const stmts = [c.env.DB.prepare('UPDATE users SET avatar_media_id=?, updated_at=? WHERE id=?').bind(mid, nowIso(), u.id)];
  if (old) stmts.push(c.env.DB.prepare('DELETE FROM media WHERE id=?').bind(old.id));
  await c.env.DB.batch(stmts);
  if (old) await kvDeleteSoft(c.env, String(old.storage_key).replace(/^kv:/, ''));
  forgetUser(u.id);
  return c.json({ avatar_media_id: mid });
});
authRoutes.delete('/profile/avatar', requireAuth(), async (c) => {
  const u = c.get('user');
  if (!u.avatar_media_id) return c.json({ ok: true });
  const old = await c.env.DB.prepare("SELECT id, storage_key FROM media WHERE id=? AND section='avatar'").bind(u.avatar_media_id).first();
  await c.env.DB.batch([c.env.DB.prepare('UPDATE users SET avatar_media_id=NULL WHERE id=?').bind(u.id), ...(old ? [c.env.DB.prepare('DELETE FROM media WHERE id=?').bind(old.id)] : [])]);
  if (old) await kvDeleteSoft(c.env, String(old.storage_key).replace(/^kv:/, ''));
  forgetUser(u.id);
  return c.json({ ok: true });
});
