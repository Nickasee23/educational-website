import { mediaHref } from './media.js';
import { Hono } from 'hono';
import { requireAuth, requirePerm, can } from './auth.js';
import { hashPassword, generatePassword, normPhone, nowIso, J } from './util.js';

export const PERMISSIONS = {
  'metro.view': 'Метро: просмотр материалов и тестов',
  'metro.edit': 'Метро: создание и изменение материалов',
  'metro.publish': 'Метро: публикация',
  'metro.results': 'Метро: просмотр чужих результатов',
  'metro.review': 'Метро: ручная проверка',
  'football.view': 'Футбол: просмотр по назначению',
  'football.edit': 'Футбол: создание и изменение',
  'football.publish': 'Футбол: публикация',
  'football.assign': 'Футбол: назначения на матчи',
  'football.results': 'Футбол: все результаты',
  'football.review': 'Футбол: ручная проверка (все)',
  'football.scoped_results': 'Футбол: результаты своей позиции и матча',
  'football.scoped_review': 'Футбол: проверка своей позиции и матча',
  'reports.export': 'Выгрузка отчётов PDF',
  'admin.users': 'Пользователи и доступ',
  'admin.design': 'Оформление сайта',
  'admin.media': 'Медиатека',
  'ai.use': 'ИИ-помощник (черновики)',
};

// ===== публичные настройки (нужны до входа: название, фон экрана входа) =====
export const settingsPublic = new Hono();
settingsPublic.get('/', async (c) => c.json(await readSettings(c)));

export async function readSettings(c) {
  const { results } = await c.env.DB.prepare('SELECT key, value FROM settings').all();
  const s = Object.fromEntries(results.map((r) => [r.key, J(r.value, {})]));
  delete s.email;
  const ids = [...Object.values(s.images || {}), ...Object.values(s.tiles || {}).flat().map((t) => t.image)].filter((x) => Number(x) > 0).map(Number);
  const rows = new Map();
  if (ids.length) {
    const { results: ms } = await c.env.DB.prepare(`SELECT * FROM media WHERE id IN (${[...new Set(ids)].join(',')})`).all();
    for (const m of ms) rows.set(m.id, await mediaHref(c, m));
  }
  const url = (id) => rows.get(Number(id)) || null;
  s.image_urls = Object.fromEntries(Object.entries(s.images || {}).map(([k, v]) => [k, url(v)]));
  for (const group of Object.values(s.tiles || {})) for (const t of group) t.image_url = url(t.image);
  return s;
}

export const adminRoutes = new Hono();
adminRoutes.use('*', requireAuth());

adminRoutes.put('/settings/:key', requirePerm('admin.design'), async (c) => {
  const key = c.req.param('key');
  if (!['site', 'images', 'tiles'].includes(key)) return c.json({ error: 'Неизвестная настройка' }, 400);
  const value = await c.req.json();
  if (key === 'images' || key === 'tiles') await makeReferencedPublic(c.env, value);
  await c.env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(key, JSON.stringify(value)).run();
  return c.json(await readSettings(c));
});

async function makeReferencedPublic(env, value) {
  // изображения оформления видны до входа, поэтому делаем их публичными
  const ids = [];
  for (const v of Object.values(value || {})) {
    if (Number.isInteger(v)) ids.push(v);
    else if (Array.isArray(v)) v.forEach((t) => Number.isInteger(t?.image) && ids.push(t.image));
  }
  for (const id of ids) await env.DB.prepare("UPDATE media SET visibility='public' WHERE id=? AND kind='image'").bind(id).run();
}

// ===== роли и права =====
adminRoutes.get('/roles', async (c) => {
  const { results: roles } = await c.env.DB.prepare('SELECT * FROM roles ORDER BY section, id').all();
  const { results: perms } = await c.env.DB.prepare('SELECT * FROM role_permissions').all();
  for (const r of roles) r.perms = perms.filter((p) => p.role_id === r.id).map((p) => p.perm);
  return c.json({ roles, permissions: PERMISSIONS });
});
adminRoutes.post('/roles', requirePerm('admin.users'), async (c) => {
  const { section, title, perms = [] } = await c.req.json();
  const code = 'custom_' + Date.now();
  const r = await c.env.DB.prepare('INSERT INTO roles (section, code, title) VALUES (?,?,?) RETURNING *').bind(section, code, title).first();
  await setPerms(c.env, r.id, perms);
  return c.json({ role: r });
});
adminRoutes.put('/roles/:id', requirePerm('admin.users'), async (c) => {
  const id = Number(c.req.param('id'));
  const { title, perms } = await c.req.json();
  const role = await c.env.DB.prepare('SELECT * FROM roles WHERE id=?').bind(id).first();
  if (role?.code === 'owner') return c.json({ error: 'Роль главного администратора не редактируется' }, 400);
  if (title) await c.env.DB.prepare('UPDATE roles SET title=? WHERE id=?').bind(title, id).run();
  if (perms) await setPerms(c.env, id, perms.filter((p) => p !== '*'));
  return c.json({ ok: true });
});
adminRoutes.delete('/roles/:id', requirePerm('admin.users'), async (c) => {
  await c.env.DB.prepare('DELETE FROM roles WHERE id=? AND system=0').bind(Number(c.req.param('id'))).run();
  return c.json({ ok: true });
});
async function setPerms(env, roleId, perms) {
  await env.DB.prepare('DELETE FROM role_permissions WHERE role_id=?').bind(roleId).run();
  for (const p of perms) if (PERMISSIONS[p]) await env.DB.prepare('INSERT INTO role_permissions (role_id, perm) VALUES (?,?)').bind(roleId, p).run();
}

// ===== пользователи =====
adminRoutes.get('/users', requirePerm('admin.users', 'football.assign'), async (c) => {
  const q = `%${c.req.query('q') || ''}%`;
  const { results: users } = await c.env.DB.prepare(
    `SELECT id, login, phone, email, full_name, birth_date, is_owner, active, account_expires_at, created_at FROM users
     WHERE full_name LIKE ? OR login LIKE ? OR IFNULL(phone,'') LIKE ? ORDER BY full_name LIMIT 1000`).bind(q, q, q).all();
  const { results: ur } = await c.env.DB.prepare('SELECT ur.user_id, ur.role_id, ur.expires_at, r.title, r.section FROM user_roles ur JOIN roles r ON r.id=ur.role_id').all();
  for (const u of users) u.roles = ur.filter((x) => x.user_id === u.id);
  return c.json({ users });
});

adminRoutes.get('/users/:id', requirePerm('admin.users'), async (c) => {
  const id = Number(c.req.param('id'));
  const u = await c.env.DB.prepare('SELECT id, login, phone, email, full_name, birth_date, is_owner, active, account_expires_at FROM users WHERE id=?').bind(id).first();
  if (!u) return c.json({ error: 'Не найден' }, 404);
  u.roles = (await c.env.DB.prepare('SELECT ur.role_id, ur.expires_at, r.title, r.section FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=?').bind(id).all()).results;
  u.assignments = (await c.env.DB.prepare('SELECT a.*, m.title match_title, p.title position_title FROM assignments a JOIN matches m ON m.id=a.match_id JOIN positions p ON p.id=a.position_id WHERE a.user_id=? ORDER BY a.starts_at DESC').bind(id).all()).results;
  u.attempts = (await c.env.DB.prepare('SELECT id, title, section, status, score, max_score, started_at, submitted_at FROM attempts WHERE user_id=? ORDER BY id DESC LIMIT 200').bind(id).all()).results;
  return c.json({ user: u });
});

async function validateUser(env, body, id = null) {
  const phone = body.phone ? normPhone(body.phone) : null;
  if (body.phone && !phone) return 'Телефон должен быть российским номером, например +7 900 000-00-00';
  if (!String(body.full_name || '').trim()) return 'Укажите ФИО';
  const login = String(body.login || phone || '').trim();
  if (!login) return 'Укажите логин или телефон';
  const dup = await env.DB.prepare('SELECT id FROM users WHERE (login=? COLLATE NOCASE OR (phone IS NOT NULL AND phone=?) OR (email IS NOT NULL AND email=? COLLATE NOCASE)) AND id IS NOT ?')
    .bind(login, phone, (body.email || '').toLowerCase() || null, id).first();
  if (dup) return 'Логин, телефон или почта уже заняты другим пользователем';
  return null;
}

adminRoutes.post('/users', requirePerm('admin.users', 'football.assign'), async (c) => {
  const me = c.get('user');
  const b = await c.req.json();
  const err = await validateUser(c.env, b); if (err) return c.json({ error: err }, 400);
  const phone = b.phone ? normPhone(b.phone) : null;
  const password = b.password || generatePassword();
  const r = await c.env.DB.prepare(
    `INSERT INTO users (login, phone, email, full_name, birth_date, password_hash, is_owner, account_expires_at, must_change_password)
     VALUES (?,?,?,?,?,?,?,?,1) RETURNING id`)
    .bind(String(b.login || phone).trim(), phone, b.email ? b.email.toLowerCase() : null, b.full_name.trim(), b.birth_date || null,
      await hashPassword(password), me.is_owner && b.is_owner ? 1 : 0, b.account_expires_at || null).first();
  if (can(me, 'admin.users')) await setUserRoles(c.env, r.id, b.roles || []);
  await audit(c, 'user.create', { id: r.id });
  return c.json({ id: r.id, initial_password: password, note: 'Передайте пароль сотруднику лично. Он не хранится в открытом виде и больше не будет показан.' });
});

adminRoutes.put('/users/:id', requirePerm('admin.users'), async (c) => {
  const me = c.get('user');
  const id = Number(c.req.param('id'));
  const b = await c.req.json();
  const err = await validateUser(c.env, b, id); if (err) return c.json({ error: err }, 400);
  const target = await c.env.DB.prepare('SELECT is_owner FROM users WHERE id=?').bind(id).first();
  if (target?.is_owner && !me.is_owner) return c.json({ error: 'Главного администратора может менять только он сам' }, 403);
  const phone = b.phone ? normPhone(b.phone) : null;
  await c.env.DB.prepare('UPDATE users SET login=?, phone=?, email=?, full_name=?, birth_date=?, active=?, account_expires_at=?, updated_at=? WHERE id=?')
    .bind(String(b.login || phone).trim(), phone, b.email ? b.email.toLowerCase() : null, b.full_name.trim(), b.birth_date || null, b.active === false ? 0 : 1, b.account_expires_at || null, nowIso(), id).run();
  if (b.roles) await setUserRoles(c.env, id, b.roles);
  await audit(c, 'user.update', { id });
  return c.json({ ok: true });
});

adminRoutes.post('/users/:id/reset-password', requirePerm('admin.users'), async (c) => {
  const id = Number(c.req.param('id'));
  const target = await c.env.DB.prepare('SELECT is_owner FROM users WHERE id=?').bind(id).first();
  if (target?.is_owner && !c.get('user').is_owner) return c.json({ error: 'Недостаточно прав' }, 403);
  const password = generatePassword();
  await c.env.DB.prepare('UPDATE users SET password_hash=?, must_change_password=1, updated_at=? WHERE id=?').bind(await hashPassword(password), nowIso(), id).run();
  await audit(c, 'user.reset_password', { id });
  return c.json({ initial_password: password });
});

async function setUserRoles(env, userId, roles) {
  await env.DB.prepare('DELETE FROM user_roles WHERE user_id=?').bind(userId).run();
  for (const r of roles) {
    const role = await env.DB.prepare('SELECT code FROM roles WHERE id=?').bind(r.role_id).first();
    if (!role || role.code === 'owner') continue;
    await env.DB.prepare('INSERT OR REPLACE INTO user_roles (user_id, role_id, expires_at) VALUES (?,?,?)').bind(userId, r.role_id, r.expires_at || null).run();
  }
}

adminRoutes.get('/audit', requirePerm('admin.users'), async (c) => {
  const { results } = await c.env.DB.prepare('SELECT a.*, u.full_name FROM audit_log a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 300').all();
  return c.json({ items: results });
});

export async function audit(c, action, details) {
  await c.env.DB.prepare('INSERT INTO audit_log (user_id, action, details) VALUES (?,?,?)').bind(c.get('user')?.id ?? null, action, JSON.stringify(details)).run();
}
