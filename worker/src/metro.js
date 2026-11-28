import { Hono } from 'hono';
import { requireAuth, requirePerm, can } from './auth.js';
import { cached, jsonEtag } from './cache.js';
import { documentsBase, documentPage, docRoleMap, docAccessibleFor, groupsAll, STATUSES } from './content.js';
import { crud } from './crud.js';
import { saveQuestion, loadQuestions } from './questions.js';
import { J, nowIso } from './util.js';

export const metroRoutes = new Hono();
metroRoutes.use('*', requireAuth());
metroRoutes.use('*', async (c, next) => {
  const u = c.get('user');
  if (!u.sections.has('metro') && !can(u, 'metro.edit')) return c.json({ error: 'Нет доступа к разделу «Метрополитен»' }, 403);
  await next();
});

const modeOf = (c) => (can(c.get('user'), 'metro.edit') && c.req.query('all') ? 'all' : 'pub');
const norm = (s) => String(s ?? '').toLowerCase();
const has = (q, ...fields) => !q || fields.some((f) => norm(f).includes(q));

// ===== Ученик: общее содержимое берётся из кэша (см. cache.js), права пользователя применяются поверх =====
metroRoutes.get('/documents', async (c) => {
  const u = c.get('user');
  const q = norm(c.req.query('q')), topic = c.req.query('topic');
  const base = await documentsBase(c, modeOf(c));
  const out = base.items.filter((d) => docAccessibleFor(u, base.roleMap, d.id) && (!topic || d.topic === topic) && has(q, d.title, d.code));
  const topics = [...new Set(out.map((d) => d.topic).filter(Boolean))].sort();
  return jsonEtag(c, { items: out, topics });
});

metroRoutes.get('/documents/:id', async (c) => {
  const u = c.get('user');
  const id = Number(c.req.param('id'));
  const edit = can(u, 'metro.edit');
  const page = await documentPage(c, id, edit);
  if (!page || (page.document.status !== 'published' && !edit)) return c.json({ error: 'Документ не найден или снят с публикации' }, 404);
  if (!docAccessibleFor(u, await docRoleMap(c), id)) return c.json({ error: 'Нет доступа к документу' }, 403);
  return jsonEtag(c, page, { maxAge: 30 });
});

metroRoutes.get('/groups', async (c) => jsonEtag(c, { items: await groupsAll(c) }, { maxAge: 30 }));

metroRoutes.get('/tickets', async (c) => {
  const mode = modeOf(c);
  const items = await cached(c, `tickets:${mode}`, async () => (await c.env.DB.prepare(
    `SELECT t.*, (SELECT COUNT(*) FROM questions q WHERE q.ticket_id=t.id AND q.status='published') question_count
     FROM tickets t WHERE t.status ${STATUSES[mode]} ORDER BY t.number`).all()).results);
  return jsonEtag(c, { items }, { maxAge: 30 });
});

// «Изучить»: вопросы + эталоны + ссылки на пункты. Для «Проверить себя» и «Случайный билет» — /api/tests/start.
metroRoutes.get('/tickets/:id/study', async (c) => {
  const id = Number(c.req.param('id')), mode = modeOf(c);
  const data = await cached(c, `study:${id}:${mode}`, async () => {
    const t = await c.env.DB.prepare(`SELECT * FROM tickets WHERE id=? AND status ${STATUSES[mode]}`).bind(id).first();
    if (!t) return null;
    const qs = await loadQuestions(c.env, "q.ticket_id=? AND q.status='published'", [t.id]);
    return { ticket: t, questions: qs.map((q) => ({ id: q.id, type: q.type, source_ref: q.source_ref, max_points: q.max_points, body: q.body, document_id: q.document_id })) };
  });
  if (!data) return c.json({ error: 'Билет не найден' }, 404);
  return jsonEtag(c, data, { maxAge: 30 });
});

metroRoutes.get('/videos', async (c) => {
  const q = norm(c.req.query('q')), mode = modeOf(c);
  const all = await cached(c, `videos:${mode}`, async () => (await c.env.DB.prepare(`SELECT * FROM videos WHERE section='metro' AND status ${STATUSES[mode]} ORDER BY topic, title`).all()).results.map((v) => ({ ...v, doc_ids: J(v.doc_ids, []) })));
  return jsonEtag(c, { items: all.filter((v) => has(q, v.title, v.topic, v.equipment)) }, { maxAge: 30 });
});

const memosAll = (c, mode) => cached(c, `memos:${mode}`, async () => (await c.env.DB.prepare(`SELECT m.*, d.code doc_code FROM memos m LEFT JOIN documents d ON d.id=m.doc_id WHERE m.status ${STATUSES[mode]} ORDER BY m.id`).all()).results);
metroRoutes.get('/memos', async (c) => {
  const q = norm(c.req.query('q'));
  // в списке текст памятки не нужен (только название/оборудование/документ) — по нему лишь ищем; сам текст отдаёт /memos/:id
  const items = (await memosAll(c, modeOf(c))).filter((m) => has(q, m.title, m.equipment, m.text, m.doc_code)).map(({ text, ...m }) => m);
  return jsonEtag(c, { items }, { maxAge: 30 });
});

metroRoutes.get('/memos/:id', async (c) => {
  const id = Number(c.req.param('id')), mode = modeOf(c);
  const m = await cached(c, `memo:${id}:${mode}`, async () => (await c.env.DB.prepare(`SELECT m.*, d.code doc_code, d.title doc_title FROM memos m LEFT JOIN documents d ON d.id=m.doc_id WHERE m.id=? AND m.status ${STATUSES[mode]}`).bind(id).first()) || null);
  if (!m) return c.json({ error: 'Памятка не найдена' }, 404);
  return jsonEtag(c, { memo: m }, { maxAge: 30 });
});

// ===== Администрирование метро =====
const E = 'metro.edit';
crud(metroRoutes, '/admin/documents', 'documents', ['code', 'title', 'topic', 'edition', 'original_media_id', 'source_note', 'status', 'sort', 'needs_review_note'], { perm: E, order: 'sort, code', search: ['code', 'title', 'topic'], lite: 'code, title',
  after: async (c, r, b) => {
    await c.env.DB.prepare('UPDATE documents SET updated_at=? WHERE id=?').bind(nowIso(), r.id).run();
    if (Array.isArray(b.role_ids)) {
      await c.env.DB.prepare('DELETE FROM doc_role_access WHERE document_id=?').bind(r.id).run();
      for (const rid of b.role_ids) await c.env.DB.prepare('INSERT INTO doc_role_access (document_id, role_id) VALUES (?,?)').bind(r.id, rid).run();
    }
    // новая редакция оригинала → отметить связанные материалы для пересмотра
    if (b.new_edition) {
      const note = `Загружена новая редакция (${b.edition || ''}). Пересмотрите лекцию, конспект, вопросы, памятки и билеты, ссылающиеся на документ.`;
      await c.env.DB.prepare('UPDATE documents SET needs_review_note=? WHERE id=?').bind(note, r.id).run();
    }
  } });
crud(metroRoutes, '/admin/groups', 'doc_groups', ['title', 'doc_ids'], { perm: E, jsonFields: ['doc_ids'], order: 'title', search: ['title'] });
crud(metroRoutes, '/admin/tickets', 'tickets', ['number', 'title', 'note', 'status'], { perm: E, order: 'number', search: ['title', 'number'], lite: 'number, title' });
crud(metroRoutes, '/admin/videos', 'videos', ['section', 'title', 'topic', 'equipment', 'media_id', 'external_url', 'doc_ids', 'status'], { perm: E, jsonFields: ['doc_ids'], where: "section='metro'", defaults: { section: 'metro' }, order: 'topic, title', search: ['title', 'topic', 'equipment'] });
crud(metroRoutes, '/admin/memos', 'memos', ['title', 'equipment', 'text', 'media_id', 'doc_id', 'source_ref', 'status'], { perm: E, order: 'title', search: ['title', 'equipment'] });

metroRoutes.put('/admin/documents/:id/materials/:kind', requirePerm(E), async (c) => {
  const id = Number(c.req.param('id')), kind = c.req.param('kind');
  if (!['lecture', 'summary'].includes(kind)) return c.json({ error: 'kind = lecture | summary' }, 400);
  const { content, status } = await c.req.json();
  if (status === 'published' && !can(c.get('user'), 'metro.publish')) return c.json({ error: 'Нет права публикации' }, 403);
  await c.env.DB.prepare(`INSERT INTO doc_materials (document_id, kind, content, status, updated_at) VALUES (?,?,?,?,?)
    ON CONFLICT(document_id, kind) DO UPDATE SET content=excluded.content, status=excluded.status, updated_at=excluded.updated_at, ai_generated=CASE WHEN excluded.status='published' THEN 0 ELSE ai_generated END`)
    .bind(id, kind, content || '', status || 'draft', nowIso()).run();
  return c.json({ ok: true });
});

// Импорт пакета (формат описан в README, раздел «Формат импорта»)
metroRoutes.post('/admin/import', requirePerm(E), async (c) => c.json(await importBundle(c.env, await c.req.json())));

export async function importBundle(env, bundle) {
  const report = { documents: 0, materials: 0, questions: 0, drafts: [], tickets: 0, groups: 0, memos: 0, videos: 0, warnings: [] };
  const docIdByCode = {};
  for (const [i, d] of (bundle.documents || []).entries()) {
    if (!d.code || !d.title) { report.warnings.push(`documents[${i}]: нужны code и title`); continue; }
    const r = await env.DB.prepare(`INSERT INTO documents (code, title, topic, edition, original_media_id, source_note, status, sort) VALUES (?,?,?,?,?,?,?,?)
      ON CONFLICT(code) DO UPDATE SET title=excluded.title, topic=excluded.topic, edition=excluded.edition,
        original_media_id=COALESCE(excluded.original_media_id, documents.original_media_id), source_note=excluded.source_note, status=excluded.status, sort=excluded.sort, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
      RETURNING id`).bind(d.code, d.title, d.topic || null, d.edition || null, d.original_media_id || null, d.source_note || null, d.status || 'draft', d.sort ?? i).first();
    docIdByCode[d.code] = r.id; report.documents++;
    for (const kind of ['lecture', 'summary']) if (typeof d[kind] === 'string') {
      await env.DB.prepare(`INSERT INTO doc_materials (document_id, kind, content, status) VALUES (?,?,?,?) ON CONFLICT(document_id, kind) DO UPDATE SET content=excluded.content, status=excluded.status, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')`)
        .bind(r.id, kind, d[kind], d.materials_status || d.status || 'draft').run();
      report.materials++;
    }
    for (const [j, q] of (d.questions || []).entries()) {
      const ext = q.key || `${d.code}#${j + 1}`;
      const ex = await env.DB.prepare('SELECT id FROM questions WHERE ext_key=?').bind(ext).first();
      const res = await saveQuestion(env, { ...q, section: 'metro', document_id: r.id, ext_key: ext, status: q.status || 'published' }, ex?.id);
      report.questions++;
      if (res.errors.length) report.drafts.push(`${ext}: ${res.errors.join('; ')}`);
    }
  }
  const { results: allDocs } = await env.DB.prepare('SELECT id, code FROM documents').all();
  for (const d of allDocs) docIdByCode[d.code] ??= d.id;
  for (const g of bundle.groups || []) {
    const ids = (g.codes || []).map((c) => docIdByCode[c]).filter(Boolean);
    const ex = await env.DB.prepare('SELECT id FROM doc_groups WHERE title=?').bind(g.title).first();
    if (ex) await env.DB.prepare('UPDATE doc_groups SET doc_ids=? WHERE id=?').bind(JSON.stringify(ids), ex.id).run();
    else await env.DB.prepare('INSERT INTO doc_groups (title, doc_ids) VALUES (?,?)').bind(g.title, JSON.stringify(ids)).run();
    report.groups++;
  }
  for (const t of bundle.tickets || []) {
    const r = await env.DB.prepare(`INSERT INTO tickets (number, title, note, status) VALUES (?,?,?,?) ON CONFLICT(number) DO UPDATE SET title=excluded.title, note=excluded.note, status=excluded.status RETURNING id`)
      .bind(t.number, t.title || `Билет №${t.number}`, t.note || null, t.status || 'published').first();
    report.tickets++;
    for (const [j, q] of (t.questions || []).entries()) {
      const ext = q.key || `ticket${t.number}#${j + 1}`;
      const ex = await env.DB.prepare('SELECT id FROM questions WHERE ext_key=?').bind(ext).first();
      const res = await saveQuestion(env, { ...q, section: 'metro', ticket_id: r.id, document_id: q.document_code ? docIdByCode[q.document_code] : null, ext_key: ext, status: q.status || 'published' }, ex?.id);
      report.questions++;
      if (res.errors.length) report.drafts.push(`${ext}: ${res.errors.join('; ')}`);
    }
  }
  // памятки (JPEG) и видео: повторный импорт обновляет запись с тем же названием
  for (const m of bundle.memos || []) {
    if (!m.title) continue;
    const docId = m.doc_code ? docIdByCode[m.doc_code] || null : null;
    const ex = await env.DB.prepare('SELECT id FROM memos WHERE title=?').bind(m.title).first();
    if (ex) await env.DB.prepare('UPDATE memos SET equipment=?, text=?, media_id=COALESCE(?, media_id), doc_id=?, source_ref=?, status=? WHERE id=?')
      .bind(m.equipment || null, m.text || null, m.media_id || null, docId, m.source_ref || null, m.status || 'published', ex.id).run();
    else await env.DB.prepare('INSERT INTO memos (title, equipment, text, media_id, doc_id, source_ref, status) VALUES (?,?,?,?,?,?,?)')
      .bind(m.title, m.equipment || null, m.text || null, m.media_id || null, docId, m.source_ref || null, m.status || 'published').run();
    report.memos++;
  }
  for (const v of bundle.videos || []) {
    if (!v.title) continue;
    const ids = (v.doc_codes || []).map((c) => docIdByCode[c]).filter(Boolean);
    const ex = await env.DB.prepare("SELECT id FROM videos WHERE section='metro' AND title=?").bind(v.title).first();
    if (ex) await env.DB.prepare('UPDATE videos SET topic=?, equipment=?, media_id=COALESCE(?, media_id), external_url=?, doc_ids=?, status=? WHERE id=?')
      .bind(v.topic || null, v.equipment || null, v.media_id || null, v.external_url || null, JSON.stringify(ids), v.status || 'published', ex.id).run();
    else await env.DB.prepare("INSERT INTO videos (section, title, topic, equipment, media_id, external_url, doc_ids, status) VALUES ('metro',?,?,?,?,?,?,?)")
      .bind(v.title, v.topic || null, v.equipment || null, v.media_id || null, v.external_url || null, JSON.stringify(ids), v.status || 'published').run();
    report.videos++;
  }
  // снять с публикации вопросы документа, которых больше нет в пакете (ключи изменились или вопрос удалён)
  for (const p of bundle.prune || []) {
    const docId = docIdByCode[p.code];
    if (!docId || !Array.isArray(p.keys)) continue;
    const r = await env.DB.prepare("UPDATE questions SET status='unpublished' WHERE document_id=? AND ticket_id IS NULL AND status!='unpublished' AND ext_key NOT IN (SELECT value FROM json_each(?))")
      .bind(docId, JSON.stringify(p.keys)).run();
    report.archived = (report.archived || 0) + (r.meta?.changes || 0);
  }
  return report;
}
