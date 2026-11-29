// Конструктор разделов («Администрирование → Структура сайта»): собственные разделы и подразделы владельца.
// Раздел появляется у пользователей без пересборки сайта: меню и страницы строятся по данным из D1.
// Доступ: владелец/«site.structure» видит всё; остальным — только опубликованные разделы, где совпала роль или явный пользователь.
// Пустые списки ролей и пользователей наследуют доступ родителя (для подраздела внутри метро/футбола — доступ к направлению).
import { Hono } from 'hono';
import { requireAuth, requirePerm, can } from './auth.js';
import { cached } from './cache.js';
import { J, nowIso } from './util.js';
import { mediaHref } from './media.js';

const parse = (n) => ({ ...n, labels: J(n.labels, []), blocks: J(n.blocks, []), roles: J(n.roles, []), user_ids: J(n.user_ids, []) });
export const allNodes = (c) => cached(c, 'nodes:all', async () => (await c.env.DB.prepare('SELECT * FROM site_nodes ORDER BY parent, sort, id').all()).results.map(parse));

export const isStructAdmin = (u) => can(u, 'site.structure') || can(u, '*');
/** Может ли пользователь открыть раздел (проверяется вся цепочка родителей) */
export function nodeAllowed(u, nodes, id, depth = 0) {
  if (isStructAdmin(u)) return true;
  const n = nodes.find((x) => x.id === Number(id));
  if (!n || n.status !== 'published' || depth > 12) return false;
  const parentOk = n.parent === 'root' ? true : n.parent.startsWith('n') ? nodeAllowed(u, nodes, n.parent.slice(1), depth + 1) : u.sections.has(n.parent);
  if (!parentOk) return false;
  if (n.roles.length || n.user_ids.length) return n.user_ids.includes(u.id) || u.roles.some((r) => n.roles.includes(r.id));
  if (n.parent === 'root') return false; // раздел верхнего уровня без аудитории виден только владельцу
  return true;
}
export async function nodeAccessible(c, u, id) { return nodeAllowed(u, await allNodes(c), id); }
const menuItem = (n) => ({ id: n.id, parent: n.parent, title: n.title, description: n.description, labels: n.labels, icon: n.icon, icon_color: n.icon_color, icon_bg: n.accent, accent: n.accent, image_media_id: n.image_media_id, status: n.status, sort: n.sort });

async function withImages(c, items) {
  const ids = [...new Set(items.map((n) => n.image_media_id).filter(Boolean))];
  if (!ids.length) return items;
  const { results } = await c.env.DB.prepare('SELECT id, storage_key, visibility FROM media WHERE id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(ids)).all();
  const map = new Map(); for (const m of results) map.set(m.id, await mediaHref(c, m));
  return items.map((n) => ({ ...n, image_url: map.get(n.image_media_id) || null }));
}

export const nodeRoutes = new Hono();
nodeRoutes.use('*', requireAuth());
// меню разделов для плиток: ?parent=root|metro|football|n<id>
nodeRoutes.get('/menu', async (c) => {
  const u = c.get('user'), nodes = await allNodes(c), parent = c.req.query('parent') || 'root';
  const list = nodes.filter((n) => n.parent === parent && n.status !== 'archived' && (isStructAdmin(u) ? true : nodeAllowed(u, nodes, n.id)));
  return c.json({ items: await withImages(c, list.map(menuItem)) });
});
nodeRoutes.get('/:id', async (c) => {
  const u = c.get('user'), nodes = await allNodes(c), id = Number(c.req.param('id'));
  const n = nodes.find((x) => x.id === id);
  if (!n || !nodeAllowed(u, nodes, id)) return c.json({ error: 'Раздел недоступен' }, n ? 403 : 404);
  // хлебные крошки
  const trail = []; let p = n.parent;
  while (p.startsWith('n')) { const x = nodes.find((y) => y.id === Number(p.slice(1))); if (!x) break; trail.unshift({ id: x.id, title: x.title }); p = x.parent; }
  const children = nodes.filter((x) => x.parent === 'n' + id && x.status !== 'archived' && nodeAllowed(u, nodes, x.id)).map(menuItem);
  // блоки: подставляем материалы (файлы — подписанные ссылки, тесты/видео/памятки — названия)
  const blocks = n.blocks.filter((b) => b.visible !== false || isStructAdmin(u));
  const mediaIds = blocks.flatMap((b) => [...(b.files || []).map((f) => f.media_id), ...(b.items || []).flatMap((l) => (l.files || []).map((f) => f.media_id))]).filter(Boolean);
  const testIds = blocks.flatMap((b) => (b.type === 'tests' ? b.test_ids || [] : [])), videoIds = blocks.flatMap((b) => (b.type === 'videos' ? b.video_ids || [] : [])), memoIds = blocks.flatMap((b) => (b.type === 'memos' ? b.memo_ids || [] : []));
  const q = (sql, ids) => c.env.DB.prepare(sql).bind(JSON.stringify(ids));
  const [ms, ts, vs, mm] = await c.env.DB.batch([
    q('SELECT id, storage_key, visibility, filename, mime, size, kind FROM media WHERE id IN (SELECT value FROM json_each(?))', mediaIds),
    q("SELECT id, title, kind, config, status FROM tests WHERE id IN (SELECT value FROM json_each(?))", testIds),
    q('SELECT id, title, topic, cover_media_id, external_url FROM videos WHERE id IN (SELECT value FROM json_each(?))', videoIds),
    q('SELECT id, title, source_ref FROM memos WHERE id IN (SELECT value FROM json_each(?))', memoIds),
  ]);
  const media = {}; for (const m of ms.results) media[m.id] = { id: m.id, filename: m.filename, mime: m.mime, size: m.size, kind: m.kind, url: await mediaHref(c, m) };
  const tests = Object.fromEntries(ts.results.filter((t) => t.status === 'published' || isStructAdmin(u)).map((t) => { const cf = J(t.config, {}); return [t.id, { id: t.id, title: t.title, count: cf.count || (cf.question_ids || []).length || null, duration_min: cf.duration_min || null, status: t.status }]; }));
  const videos = Object.fromEntries(vs.results.map((v) => [v.id, v])), memos = Object.fromEntries(mm.results.map((v) => [v.id, v]));
  const [withImg] = await withImages(c, [menuItem(n)]);
  return c.json({ node: { ...withImg, kind: n.kind, blocks }, trail, children: await withImages(c, children), media, tests, videos, memos, can_edit: isStructAdmin(u) });
});

// ===== Управление (под /api/admin/nodes — изменения поднимают версию кэша) =====
export const nodeAdminRoutes = new Hono();
nodeAdminRoutes.use('*', requireAuth(), requirePerm('site.structure', 'admin.design'));
nodeAdminRoutes.get('/', async (c) => {
  const [nodes, roles, users] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM site_nodes ORDER BY parent, sort, id').all(),
    c.env.DB.prepare('SELECT id, section, code, title FROM roles ORDER BY section, title').all(),
    c.env.DB.prepare("SELECT id, full_name FROM users WHERE status='active' ORDER BY full_name LIMIT 2000").all(),
  ]);
  return c.json({ nodes: await withImages(c, nodes.results.map(parse)), roles: roles.results, users: users.results });
});
const FIELDS = ['parent', 'title', 'description', 'labels', 'icon', 'icon_color', 'image_media_id', 'accent', 'kind', 'blocks', 'roles', 'user_ids', 'sort', 'status'];
const norm = (b) => {
  const o = {};
  for (const k of FIELDS) if (k in b) o[k] = ['labels', 'blocks', 'roles', 'user_ids'].includes(k) ? JSON.stringify(Array.isArray(b[k]) ? b[k] : []) : b[k] ?? null;
  if ('status' in o && !['draft', 'published', 'hidden', 'archived'].includes(o.status)) o.status = 'draft';
  if ('parent' in o && !/^(root|metro|football|admin|n\d+)$/.test(String(o.parent))) o.parent = 'root';
  if ('title' in o) o.title = String(o.title || '').trim().slice(0, 120);
  return o;
};
async function makePublic(c, b) {
  const ids = [b.image_media_id].filter(Boolean);
  if (ids.length) await c.env.DB.prepare("UPDATE media SET visibility='public' WHERE id IN (SELECT value FROM json_each(?)) AND visibility IS NOT 'public' AND section='design'").bind(JSON.stringify(ids)).run();
}
nodeAdminRoutes.post('/', async (c) => {
  const b = norm(await c.req.json());
  if (!b.title) return c.json({ error: 'Укажите название' }, 400);
  const keys = Object.keys(b);
  const r = await c.env.DB.prepare(`INSERT INTO site_nodes (${keys.join(',')}, updated_at) VALUES (${keys.map(() => '?').join(',')}, ?) RETURNING id`).bind(...keys.map((k) => b[k]), nowIso()).first();
  await makePublic(c, b);
  return c.json({ id: r.id });
});
nodeAdminRoutes.put('/:id', async (c) => {
  const id = Number(c.req.param('id')), b = norm(await c.req.json());
  if (b.parent === 'n' + id) return c.json({ error: 'Раздел не может быть вложен сам в себя' }, 400);
  if (b.parent?.startsWith('n')) { // запрет циклов при переносе
    const all = (await c.env.DB.prepare('SELECT id, parent FROM site_nodes').all()).results;
    let p = b.parent, guard = 0;
    while (p.startsWith('n') && guard++ < 50) { if (Number(p.slice(1)) === id) return c.json({ error: 'Нельзя перенести раздел внутрь его же подраздела' }, 400); p = all.find((x) => x.id === Number(p.slice(1)))?.parent || 'root'; }
  }
  const keys = Object.keys(b);
  if (!keys.length) return c.json({ ok: true });
  // запись только при изменении: связи с материалами, результатами и правами хранятся по id и при переносе не рвутся
  await c.env.DB.prepare(`UPDATE site_nodes SET ${keys.map((k) => `${k}=?`).join(',')}, updated_at=? WHERE id=? AND (${keys.map((k) => `${k} IS NOT ?`).join(' OR ')})`).bind(...keys.map((k) => b[k]), nowIso(), id, ...keys.map((k) => b[k])).run();
  await makePublic(c, b);
  return c.json({ ok: true });
});
nodeAdminRoutes.post('/reorder', async (c) => {
  const { ids } = await c.req.json();
  if (!Array.isArray(ids)) return c.json({ error: 'ids' }, 400);
  await c.env.DB.batch(ids.map((id, i) => c.env.DB.prepare('UPDATE site_nodes SET sort=? WHERE id=? AND sort IS NOT ?').bind(i, Number(id), i)));
  return c.json({ ok: true });
});
// удаление — только черновика без вложенных разделов; опубликованное архивируется
nodeAdminRoutes.delete('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const n = await c.env.DB.prepare('SELECT status, (SELECT COUNT(*) FROM site_nodes WHERE parent=?) kids FROM site_nodes WHERE id=?').bind('n' + id, id).first();
  if (!n) return c.json({ error: 'Не найден' }, 404);
  if (n.kids) return c.json({ error: 'Сначала перенесите или удалите вложенные разделы' }, 400);
  if (n.status !== 'draft') { await c.env.DB.prepare("UPDATE site_nodes SET status='archived', updated_at=? WHERE id=? AND status IS NOT 'archived'").bind(nowIso(), id).run(); return c.json({ ok: true, archived: true }); }
  await c.env.DB.prepare('DELETE FROM site_nodes WHERE id=?').bind(id).run();
  return c.json({ ok: true });
});
// Предпросмотр под ролью/пользователем: какие разделы он увидит
nodeAdminRoutes.get('/preview', async (c) => {
  const roleId = Number(c.req.query('role_id')) || null, userId = Number(c.req.query('user_id')) || null;
  const nodes = (await c.env.DB.prepare('SELECT * FROM site_nodes').all()).results.map(parse);
  let fake;
  if (userId) { const { loadUser } = await import('./auth.js'); fake = await loadUser(c.env, userId); }
  else { const r = roleId ? await c.env.DB.prepare('SELECT id, section, code, title FROM roles WHERE id=?').bind(roleId).first() : null; fake = { id: -1, roles: r ? [r] : [], perms: new Set(), sections: new Set(r ? [r.section] : []) }; }
  if (!fake) return c.json({ error: 'Пользователь не найден' }, 404);
  if (fake.perms.has?.('*')) return c.json({ visible: nodes.map((n) => n.id), note: 'Владелец видит всё' });
  return c.json({ visible: nodes.filter((n) => n.status !== 'archived' && nodeAllowed({ ...fake, perms: new Set() }, nodes, n.id)).map((n) => n.id) });
});
