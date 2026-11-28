// Универсальный CRUD для простых справочных таблиц админки.
import { requirePerm } from './auth.js';

/**
 * @param app Hono
 * @param path базовый путь
 * @param table таблица
 * @param fields разрешённые поля
 * @param opts {perm, jsonFields, where (sql фильтр для списка), order, defaults, listCols (поля списка без тяжёлых колонок),
 *              enrich(env, items), enrichOne(env, item), after(c, row, body), touch (ставить updated_at)}
 */
export function crud(app, path, table, fields, opts = {}) {
  const perm = opts.perm;
  const jsonFields = new Set(opts.jsonFields || []);
  const order = opts.order || 'id DESC';
  const pack = (b) => {
    const out = {};
    for (const f of fields) if (b[f] !== undefined) out[f] = jsonFields.has(f) ? JSON.stringify(b[f] ?? []) : b[f] === '' ? null : typeof b[f] === 'boolean' ? (b[f] ? 1 : 0) : b[f];
    return out;
  };
  const unpack = (r) => { if (r) for (const f of jsonFields) if (typeof r[f] === 'string') try { r[f] = JSON.parse(r[f]); } catch {} return r; };

  // Список с постраничной выдачей: ?limit (по умолчанию 50, максимум 200) & offset & q (поиск по opts.search).
  // ?lite=1 — только поля для выпадающих списков (id + opts.lite), до 2000 строк, без тяжёлых колонок.
  app.get(path, requirePerm(...[].concat(perm)), async (c) => {
    const lite = !!c.req.query('lite');
    const limit = lite ? 2000 : Math.min(Math.max(Number(c.req.query('limit')) || 50, 1), 200);
    const offset = lite ? 0 : Math.max(Number(c.req.query('offset')) || 0, 0);
    const w = [], b = [];
    if (opts.where) w.push(`(${opts.where})`);
    const q = String(c.req.query('q') || '').trim();
    if (q && opts.search?.length) { w.push(`(${opts.search.map((f) => `IFNULL(${f},'') LIKE ?`).join(' OR ')})`); opts.search.forEach(() => b.push(`%${q}%`)); }
    const where = w.length ? `WHERE ${w.join(' AND ')}` : '';
    const cols = lite ? `id, ${opts.lite || 'title'}` : opts.listCols || '*';
    const [list, cnt] = await c.env.DB.batch([
      c.env.DB.prepare(`SELECT ${cols} FROM ${table} ${where} ORDER BY ${order} LIMIT ? OFFSET ?`).bind(...b, limit, offset),
      c.env.DB.prepare(`SELECT COUNT(*) n FROM ${table} ${where}`).bind(...b),
    ]);
    const items = list.results.map(unpack);
    if (opts.enrich) await opts.enrich(c.env, items);
    return c.json({ items, total: cnt.results[0].n, limit, offset });
  });
  app.get(`${path}/:id`, requirePerm(...[].concat(perm)), async (c) => {
    const r = await c.env.DB.prepare(`SELECT * FROM ${table} WHERE id=?`).bind(Number(c.req.param('id'))).first();
    if (!r) return c.json({ error: 'Не найдено' }, 404);
    unpack(r);
    if (opts.enrichOne) await opts.enrichOne(c.env, r);
    return c.json({ item: r });
  });
  app.post(path, requirePerm(...[].concat(perm)), async (c) => {
    const b = { ...(opts.defaults || {}), ...(await c.req.json()) };
    const d = pack(b);
    if (opts.touch) d.updated_at = new Date().toISOString();
    const keys = Object.keys(d);
    if (!keys.length) return c.json({ error: 'Пустые данные' }, 400);
    const r = await c.env.DB.prepare(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')}) RETURNING *`).bind(...Object.values(d)).first();
    if (opts.after) await opts.after(c, r, b);
    return c.json({ item: unpack(r) });
  });
  app.put(`${path}/:id`, requirePerm(...[].concat(perm)), async (c) => {
    const id = Number(c.req.param('id'));
    const b = await c.req.json();
    const d = pack(b);
    if (opts.touch) d.updated_at = new Date().toISOString();
    const keys = Object.keys(d);
    // обновление и чтение результата — одним пакетом (1 обращение к D1)
    const sel = c.env.DB.prepare(`SELECT * FROM ${table} WHERE id=?`).bind(id);
    const res = await c.env.DB.batch(keys.length ? [c.env.DB.prepare(`UPDATE ${table} SET ${keys.map((k) => `${k}=?`).join(',')} WHERE id=?`).bind(...Object.values(d), id), sel] : [sel]);
    const r = res[res.length - 1].results[0];
    if (!r) return c.json({ error: 'Не найдено' }, 404);
    if (opts.after) await opts.after(c, r, b);
    return c.json({ item: unpack(r) });
  });
  app.delete(`${path}/:id`, requirePerm(...[].concat(perm)), async (c) => {
    await c.env.DB.prepare(`DELETE FROM ${table} WHERE id=?`).bind(Number(c.req.param('id'))).run();
    return c.json({ ok: true });
  });
}
