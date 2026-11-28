// Темы и подтемы (папки) каталога, ручные связи между материалами, покрытие тем вопросами.
// Подключается к /api/metro (чтение — всем с доступом к разделу, правка — metro.edit). Общие данные кэшируются (cache.js).
import { requirePerm } from './auth.js';
import { cached, jsonEtag } from './cache.js';

export const KINDS = ['document', 'video', 'memo', 'ticket', 'lesson'];
const TABLE = { document: ['documents', 'code || \' \' || title', "status='published'"], video: ['videos', 'title', "status='published'"], memo: ['memos', 'title', "status='published'"], ticket: ['tickets', 'title', "status='published'"], lesson: ['lessons', 'title', "status='published'"] };

/** Дерево тем с привязками и числом вопросов (по документам темы). Один пакет запросов, результат в кэше. */
export const topicsTree = (c) => cached(c, 'topics', async () => {
  const [tr, ir, qr] = await c.env.DB.batch([
    c.env.DB.prepare("SELECT id, parent_id, title, description, missing_sources, sort FROM topics WHERE section='metro' ORDER BY sort, title"),
    c.env.DB.prepare('SELECT topic_id, kind, item_id FROM topic_items'),
    c.env.DB.prepare("SELECT document_id, COUNT(*) n FROM questions WHERE status='published' AND ticket_id IS NULL AND document_id IS NOT NULL GROUP BY document_id"),
  ]);
  const qn = Object.fromEntries(qr.results.map((r) => [r.document_id, r.n]));
  const topics = tr.results.map((t) => ({ ...t, items: {} }));
  const byId = Object.fromEntries(topics.map((t) => [t.id, t]));
  for (const r of ir.results) { const t = byId[r.topic_id]; if (t) (t.items[r.kind] ||= []).push(r.item_id); }
  for (const t of topics) t.question_count = (t.items.document || []).reduce((s, id) => s + (qn[id] || 0), 0);
  // вопросы подтем входят в тему-родителя
  for (const t of topics) if (t.parent_id && byId[t.parent_id]) byId[t.parent_id].question_count_total = (byId[t.parent_id].question_count_total || byId[t.parent_id].question_count) + t.question_count;
  return topics;
});

/** Связи материала (обе стороны) с названиями — одним запросом */
export async function relationsOf(env, kind, id) {
  const { results } = await env.DB.prepare(`SELECT r.id, CASE WHEN r.a_kind=?1 AND r.a_id=?2 THEN r.b_kind ELSE r.a_kind END kind, CASE WHEN r.a_kind=?1 AND r.a_id=?2 THEN r.b_id ELSE r.a_id END item_id, r.note
    FROM relations r WHERE (r.a_kind=?1 AND r.a_id=?2) OR (r.b_kind=?1 AND r.b_id=?2)`).bind(kind, id).all();
  if (!results.length) return [];
  // названия — одним пакетом по видам
  const kinds = [...new Set(results.map((r) => r.kind))].filter((k) => TABLE[k]);
  const res = await env.DB.batch(kinds.map((k) => env.DB.prepare(`SELECT id, ${TABLE[k][1]} title, status FROM ${TABLE[k][0]} WHERE id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(results.filter((r) => r.kind === k).map((r) => r.item_id)))));
  const names = {};
  kinds.forEach((k, i) => { for (const r of res[i].results) names[`${k}:${r.id}`] = r; });
  return results.filter((r) => names[`${r.kind}:${r.item_id}`]).map((r) => ({ ...r, title: names[`${r.kind}:${r.item_id}`].title, status: names[`${r.kind}:${r.item_id}`].status }));
}

export function mountTopics(app) {
  app.get('/topics', async (c) => jsonEtag(c, { items: await topicsTree(c) }, { maxAge: 30 }));
  app.get('/relations/:kind/:id', async (c) => {
    const kind = c.req.param('kind');
    if (!TABLE[kind]) return c.json({ error: 'kind' }, 400);
    const items = await cached(c, `rel:${kind}:${c.req.param('id')}`, () => relationsOf(c.env, kind, Number(c.req.param('id'))));
    return jsonEtag(c, { items: items.filter((r) => r.status === 'published' || r.status == null) }, { maxAge: 30 });
  });

  const E = requirePerm('metro.edit');
  app.post('/admin/topics', E, async (c) => {
    const b = await c.req.json();
    if (!String(b.title || '').trim()) return c.json({ error: 'Нужно название темы' }, 400);
    const r = await c.env.DB.prepare("INSERT INTO topics (section, parent_id, title, description, missing_sources, sort) VALUES ('metro',?,?,?,?,?) RETURNING *")
      .bind(b.parent_id || null, b.title.trim(), b.description || null, b.missing_sources || null, Number(b.sort) || 0).first();
    return c.json({ item: r });
  });
  // переименование, перенос в другую тему (parent_id), порядок
  app.put('/admin/topics/:id', E, async (c) => {
    const id = Number(c.req.param('id')), b = await c.req.json();
    if (b.parent_id && Number(b.parent_id) === id) return c.json({ error: 'Тема не может быть вложена сама в себя' }, 400);
    const f = ['parent_id', 'title', 'description', 'missing_sources', 'sort'].filter((k) => b[k] !== undefined);
    if (f.length) await c.env.DB.prepare(`UPDATE topics SET ${f.map((k) => `${k}=?`).join(', ')} WHERE id=?`).bind(...f.map((k) => (b[k] === '' ? null : b[k])), id).run();
    return c.json({ ok: true });
  });
  app.delete('/admin/topics/:id', E, async (c) => {
    const id = Number(c.req.param('id'));
    // подтемы поднимаются на уровень выше, материалы не удаляются
    const t = await c.env.DB.prepare('SELECT parent_id FROM topics WHERE id=?').bind(id).first();
    await c.env.DB.batch([
      c.env.DB.prepare('UPDATE topics SET parent_id=? WHERE parent_id=?').bind(t?.parent_id ?? null, id),
      c.env.DB.prepare('DELETE FROM topic_items WHERE topic_id=?').bind(id),
      c.env.DB.prepare('DELETE FROM topics WHERE id=?').bind(id),
    ]);
    return c.json({ ok: true });
  });
  // порядок тем перетаскиванием: [{id, sort, parent_id}]
  app.put('/admin/topics-order', E, async (c) => {
    const { items } = await c.req.json();
    await c.env.DB.prepare(`UPDATE topics SET sort=x.s, parent_id=x.p FROM (SELECT json_extract(value,'$.id') id, json_extract(value,'$.sort') s, json_extract(value,'$.parent_id') p FROM json_each(?)) x WHERE topics.id=x.id`)
      .bind(JSON.stringify(items || [])).run();
    return c.json({ ok: true });
  });
  // материалы темы: {kind, ids} — полный список этого вида для темы
  app.put('/admin/topics/:id/items', E, async (c) => {
    const id = Number(c.req.param('id')), { kind, ids } = await c.req.json();
    if (!KINDS.includes(kind)) return c.json({ error: 'kind' }, 400);
    await c.env.DB.batch([
      c.env.DB.prepare('DELETE FROM topic_items WHERE topic_id=? AND kind=?').bind(id, kind),
      c.env.DB.prepare('INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) SELECT ?, ?, value FROM json_each(?)').bind(id, kind, JSON.stringify((ids || []).map(Number).filter(Boolean))),
    ]);
    return c.json({ ok: true });
  });
  // темы одного материала: {kind, item_id, topic_ids}
  app.put('/admin/item-topics', E, async (c) => {
    const { kind, item_id, topic_ids } = await c.req.json();
    if (!KINDS.includes(kind)) return c.json({ error: 'kind' }, 400);
    await c.env.DB.batch([
      c.env.DB.prepare('DELETE FROM topic_items WHERE kind=? AND item_id=?').bind(kind, Number(item_id)),
      c.env.DB.prepare('INSERT OR IGNORE INTO topic_items (topic_id, kind, item_id) SELECT value, ?, ? FROM json_each(?)').bind(kind, Number(item_id), JSON.stringify((topic_ids || []).map(Number).filter(Boolean))),
    ]);
    return c.json({ ok: true });
  });

  // Связи (видны с обеих сторон, удаляются одной строкой)
  app.get('/admin/relations/:kind/:id', E, async (c) => c.json({ items: await relationsOf(c.env, c.req.param('kind'), Number(c.req.param('id'))) }));
  app.post('/admin/relations', E, async (c) => {
    const b = await c.req.json();
    if (!TABLE[b.a_kind] || !TABLE[b.b_kind] || !b.a_id || !b.b_id) return c.json({ error: 'Нужны оба материала' }, 400);
    if (b.a_kind === b.b_kind && Number(b.a_id) === Number(b.b_id)) return c.json({ error: 'Нельзя связать материал сам с собой' }, 400);
    // одна пара — одна запись независимо от направления
    const [x, y] = [[b.a_kind, Number(b.a_id)], [b.b_kind, Number(b.b_id)]].sort((p, q) => `${p[0]}:${p[1]}`.localeCompare(`${q[0]}:${q[1]}`));
    await c.env.DB.prepare('INSERT OR IGNORE INTO relations (a_kind, a_id, b_kind, b_id, note) VALUES (?,?,?,?,?)').bind(x[0], x[1], y[0], y[1], b.note || null).run();
    return c.json({ ok: true });
  });
  app.delete('/admin/relations/:id', E, async (c) => {
    await c.env.DB.prepare('DELETE FROM relations WHERE id=?').bind(Number(c.req.param('id'))).run();
    return c.json({ ok: true });
  });

  // Покрытие: темы без вопросов, документы без вопросов, чего не хватает (без выдумывания вопросов)
  app.get('/admin/coverage', E, async (c) => {
    const topics = await topicsTree(c);
    const [dr, qr] = await c.env.DB.batch([
      c.env.DB.prepare('SELECT id, code, title, status FROM documents ORDER BY sort, code'),
      c.env.DB.prepare(`SELECT q.document_id, q.difficulty, v.type, COUNT(*) n FROM questions q JOIN question_versions v ON v.id=q.current_version_id
        WHERE q.status='published' AND q.ticket_id IS NULL AND q.section='metro' GROUP BY q.document_id, q.difficulty, v.type`),
    ]);
    const per = {};
    for (const r of qr.results) { const p = (per[r.document_id] ||= { total: 0, easy: 0, medium: 0, hard: 0, types: {} }); p.total += r.n; p[r.difficulty] += r.n; p.types[r.type] = (p.types[r.type] || 0) + r.n; }
    const inTopic = new Set(topics.flatMap((t) => t.items.document || []));
    return c.json({
      topics: topics.map((t) => ({ id: t.id, parent_id: t.parent_id, title: t.title, documents: (t.items.document || []).length, videos: (t.items.video || []).length, memos: (t.items.memo || []).length, questions: t.question_count, missing_sources: t.missing_sources })),
      documents: dr.results.map((d) => ({ ...d, questions: per[d.id] || { total: 0, easy: 0, medium: 0, hard: 0, types: {} }, in_topic: inTopic.has(d.id) })),
    });
  });
}
