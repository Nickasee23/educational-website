// Конструктор тестов метро (ТЗ 29.11, стр. 9: A34–A38). Тесты хранятся в общей таблице tests (section='metro', kind='metro').
// config: description, topic, role_ids, difficulty, mode fixed|random, question_ids, doc_ids, count, points, pass_pct, duration_min,
//         placement {catalog, doc_ids, group_ids}, node_id. Изменение опубликованного теста повышает version (старые попытки ссылаются на прежнюю).
import { Hono } from 'hono';
import { requireAuth, can } from './auth.js';
import { cached } from './cache.js';
import { J, nowIso } from './util.js';
import { metroTestQuestionIds } from './testing.js';

const clean = (b) => ({
  description: String(b.description || '').slice(0, 4000), topic: b.topic || null,
  role_ids: (b.role_ids || []).map(Number).filter(Boolean), difficulty: ['easy', 'medium', 'hard'].includes(b.difficulty) ? b.difficulty : null,
  mode: b.mode === 'random' ? 'random' : 'fixed', question_ids: [...new Set((b.question_ids || []).map(Number).filter(Boolean))].slice(0, 300),
  doc_ids: (b.doc_ids || []).map(Number).filter(Boolean), count: Math.min(Math.max(Number(b.count) || 10, 1), 200),
  points: Number(b.points) > 0 ? Number(b.points) : null, pass_pct: Math.min(Math.max(Number(b.pass_pct) || 70, 1), 100),
  duration_min: Number(b.duration_min) > 0 ? Math.min(Number(b.duration_min), 600) : null,
  placement: { catalog: b.placement?.catalog !== false, doc_ids: (b.placement?.doc_ids || []).map(Number).filter(Boolean), group_ids: (b.placement?.group_ids || []).map(Number).filter(Boolean) },
  node_id: Number(b.node_id) || null,
});
/** Длительность, которую видит участник до старта: ручная приоритетна, иначе N вопросов = N минут */
export const testDuration = (cfg, n) => (cfg.duration_min ? { min: cfg.duration_min, rule: 'manual' } : { min: Math.max(1, n), rule: 'n_eq_min' });
const questionCount = (cfg) => (cfg.mode === 'random' ? cfg.count : (cfg.question_ids || []).length);

const allTests = (c) => cached(c, 'mtests:all', async () => {
  const { results } = await c.env.DB.prepare("SELECT id, title, status, config, version, is_sample, created_at FROM tests WHERE section='metro' AND kind='metro' ORDER BY id DESC").all();
  return results.map((t) => ({ ...t, config: J(t.config, {}) }));
});

export const metroTestsAdmin = new Hono();
metroTestsAdmin.use('*', requireAuth());
metroTestsAdmin.use('*', async (c, next) => (can(c.get('user'), 'metro.questions') || can(c.get('user'), 'metro.edit') ? next() : c.json({ error: 'Недостаточно прав' }, 403)));

metroTestsAdmin.get('/', async (c) => {
  const [items, docs, counts] = await Promise.all([
    allTests(c),
    c.env.DB.prepare('SELECT id, code, title, status FROM documents ORDER BY code').all(),
    // инструкции и число опубликованных вопросов по сложности (в т. ч. с нулём вопросов, A38/A40)
    c.env.DB.prepare(`SELECT document_id, difficulty, COUNT(*) n FROM questions WHERE section='metro' AND status='published' AND ticket_id IS NULL GROUP BY document_id, difficulty`).all(),
  ]);
  const byDoc = {};
  for (const r of counts.results) { const d = (byDoc[r.document_id] ||= { easy: 0, medium: 0, hard: 0, total: 0 }); d[r.difficulty] = r.n; d.total += r.n; }
  return c.json({
    items: items.map((t) => ({ ...t, questions: questionCount(t.config), duration: testDuration(t.config, questionCount(t.config)) })),
    docs: docs.results.map((d) => ({ ...d, q: byDoc[d.id] || { easy: 0, medium: 0, hard: 0, total: 0 } })),
  });
});
metroTestsAdmin.get('/:id', async (c) => {
  const t = (await allTests(c)).find((x) => x.id === Number(c.req.param('id')));
  return t ? c.json({ test: t }) : c.json({ error: 'Тест не найден' }, 404);
});
metroTestsAdmin.post('/', async (c) => {
  const b = await c.req.json();
  if (!String(b.title || '').trim()) return c.json({ error: 'Нужно название' }, 400);
  const r = await c.env.DB.prepare("INSERT INTO tests (section, kind, title, config, status) VALUES ('metro','metro',?,?,'draft') RETURNING id").bind(String(b.title).trim().slice(0, 200), JSON.stringify(clean(b.config || b))).first();
  return c.json({ id: r.id });
});
metroTestsAdmin.put('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const b = await c.req.json();
  const cur = await c.env.DB.prepare("SELECT status, config, title, version FROM tests WHERE id=? AND section='metro'").bind(id).first();
  if (!cur) return c.json({ error: 'Тест не найден' }, 404);
  const cfg = JSON.stringify(clean(b.config || {}));
  const title = String(b.title || cur.title).trim().slice(0, 200);
  // diff-запись: без изменений — 0 записанных строк
  const bump = cur.status === 'published' && cfg !== cur.config ? 1 : 0;
  await c.env.DB.prepare('UPDATE tests SET title=?, config=?, version=version+? WHERE id=? AND (title IS NOT ? OR config IS NOT ?)').bind(title, cfg, bump, id, title, cfg).run();
  return c.json({ ok: true, version: cur.version + bump });
});
metroTestsAdmin.put('/:id/status', async (c) => {
  const id = Number(c.req.param('id'));
  const { status } = await c.req.json();
  if (!['draft', 'published', 'unpublished', 'closed'].includes(status)) return c.json({ error: 'Неизвестный статус' }, 400);
  if (status === 'published') {
    if (!can(c.get('user'), 'metro.publish') && !can(c.get('user'), 'metro.edit')) return c.json({ error: 'Нет права публикации' }, 403);
    const t = await c.env.DB.prepare('SELECT config FROM tests WHERE id=?').bind(id).first();
    const ids = await metroTestQuestionIds(c.env, c.get('user'), J(t?.config, {}), false);
    if (!ids.length) return c.json({ error: 'Нельзя опубликовать: в тесте нет опубликованных вопросов' }, 400);
  }
  await c.env.DB.prepare('UPDATE tests SET status=? WHERE id=? AND status IS NOT ?').bind(status, id, status).run();
  return c.json({ ok: true });
});
metroTestsAdmin.post('/:id/copy', async (c) => {
  const t = await c.env.DB.prepare("SELECT title, config FROM tests WHERE id=? AND section='metro'").bind(Number(c.req.param('id'))).first();
  if (!t) return c.json({ error: 'Тест не найден' }, 404);
  const r = await c.env.DB.prepare("INSERT INTO tests (section, kind, title, config, status) VALUES ('metro','metro',?,?,'draft') RETURNING id").bind(`${t.title} (копия)`, t.config).first();
  return c.json({ id: r.id });
});
metroTestsAdmin.delete('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const used = await c.env.DB.prepare('SELECT 1 FROM attempts WHERE test_id=? LIMIT 1').bind(id).first();
  if (used) { await c.env.DB.prepare("UPDATE tests SET status='closed' WHERE id=? AND status<>'closed'").bind(id).run(); return c.json({ ok: true, note: 'По тесту уже есть попытки — он закрыт, результаты сохранены' }); }
  await c.env.DB.prepare("DELETE FROM tests WHERE id=? AND section='metro' AND kind='metro'").bind(id).run();
  return c.json({ ok: true });
});

// Участнику: опубликованные тесты каталога или карточки документа/группы, с учётом ролей; длительность видна до старта
export const metroTestsPublic = new Hono();
metroTestsPublic.use('*', requireAuth());
metroTestsPublic.get('/', async (c) => {
  const u = c.get('user');
  if (!u.sections.has('metro')) return c.json({ items: [] });
  const doc = Number(c.req.query('doc_id')) || null, group = Number(c.req.query('group_id')) || null;
  const items = (await allTests(c)).filter((t) => t.status === 'published' && !t.config.node_id)
    .filter((t) => !(t.config.role_ids || []).length || u.is_owner || t.config.role_ids.some((r) => u.roles.some((x) => x.id === r)))
    .filter((t) => (doc ? (t.config.placement?.doc_ids || []).includes(doc) : group ? (t.config.placement?.group_ids || []).includes(group) : t.config.placement?.catalog !== false));
  return c.json({ items: items.map((t) => ({ id: t.id, title: t.title, description: t.config.description, topic: t.config.topic, difficulty: t.config.difficulty, questions: questionCount(t.config), pass_pct: t.config.pass_pct, duration: testDuration(t.config, questionCount(t.config)) })) });
});
metroTestsPublic.get('/:id', async (c) => {
  const u = c.get('user');
  const t = (await allTests(c)).find((x) => x.id === Number(c.req.param('id')) && x.status === 'published');
  if (!t) return c.json({ error: 'Тест недоступен' }, 404);
  if (t.config.node_id) { const { nodeAccessible } = await import('./nodes.js'); if (!(await nodeAccessible(c, u, t.config.node_id))) return c.json({ error: 'Тест недоступен' }, 404); }
  else if (!u.sections.has('metro')) return c.json({ error: 'Тест недоступен' }, 404);
  if ((t.config.role_ids || []).length && !u.is_owner && !t.config.role_ids.some((r) => u.roles.some((x) => x.id === r))) return c.json({ error: 'Тест предназначен для других ролей' }, 403);
  return c.json({ test: { id: t.id, title: t.title, description: t.config.description, topic: t.config.topic, difficulty: t.config.difficulty, questions: questionCount(t.config), pass_pct: t.config.pass_pct, duration: testDuration(t.config, questionCount(t.config)), node_id: t.config.node_id } });
});
