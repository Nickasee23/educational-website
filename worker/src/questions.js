import { Hono } from 'hono';
import { requireAuth, can } from './auth.js';
import { validateQuestion, QUESTION_TYPES } from './grading.js';
import { J } from './util.js';

const editPerm = (section) => (section === 'football' ? 'football.edit' : 'metro.edit');

export async function loadQuestions(env, where, binds, { limit = null, offset = 0 } = {}) {
  const { results } = await env.DB.prepare(
    `SELECT q.*, v.type, v.body, v.max_points, v.source_ref, v.version, d.code doc_code, d.title doc_title
     FROM questions q JOIN question_versions v ON v.id=q.current_version_id LEFT JOIN documents d ON d.id=q.document_id
     WHERE ${where} ORDER BY q.id${limit ? ' LIMIT ? OFFSET ?' : ''}`).bind(...binds, ...(limit ? [limit, offset] : [])).all();
  return results.map((r) => ({ ...r, body: J(r.body, {}) }));
}

/** Создать или обновить вопрос. Если изменилась суть — новая версия (старые попытки не меняются). */
export async function saveQuestion(env, q, existingId = null) {
  const errors = validateQuestion(q.type, q.body || {});
  let status = q.status || 'draft';
  if (errors.length && status === 'published') status = 'draft';
  const body = JSON.stringify(q.body || {});
  const max = Number(q.max_points) || 1;
  let id = existingId;
  if (!id) {
    const r = await env.DB.prepare(
      'INSERT INTO questions (section, document_id, ticket_id, topic, difficulty, status, is_sample, ai_generated, ext_key) VALUES (?,?,?,?,?,?,?,?,?) RETURNING id')
      .bind(q.section || 'metro', q.document_id || null, q.ticket_id || null, q.topic || null, q.difficulty || 'medium', status, q.is_sample ? 1 : 0, q.ai_generated ? 1 : 0, q.ext_key || null).first();
    id = r.id;
  } else {
    await env.DB.prepare('UPDATE questions SET section=?, document_id=?, ticket_id=?, topic=?, difficulty=?, status=? WHERE id=?')
      .bind(q.section || 'metro', q.document_id || null, q.ticket_id || null, q.topic || null, q.difficulty || 'medium', status, id).run();
  }
  const cur = await env.DB.prepare('SELECT v.* FROM questions q LEFT JOIN question_versions v ON v.id=q.current_version_id WHERE q.id=?').bind(id).first();
  if (!cur?.id || cur.type !== q.type || cur.body !== body || Number(cur.max_points) !== max || (cur.source_ref || '') !== (q.source_ref || '')) {
    const version = (cur?.version || 0) + 1;
    const v = await env.DB.prepare('INSERT INTO question_versions (question_id, version, type, body, max_points, source_ref) VALUES (?,?,?,?,?,?) RETURNING id')
      .bind(id, version, q.type, body, max, q.source_ref || null).first();
    await env.DB.prepare('UPDATE questions SET current_version_id=? WHERE id=?').bind(v.id, id).run();
  }
  return { id, status, errors };
}

export const questionRoutes = new Hono();
questionRoutes.use('*', requireAuth());

questionRoutes.get('/types', (c) => c.json({ types: QUESTION_TYPES }));

questionRoutes.get('/', async (c) => {
  const section = c.req.query('section') || 'metro';
  if (!can(c.get('user'), editPerm(section))) return c.json({ error: 'Недостаточно прав' }, 403);
  const w = ['q.section=?'], b = [section];
  for (const f of ['document_id', 'ticket_id']) if (c.req.query(f)) { w.push(`q.${f}=?`); b.push(Number(c.req.query(f))); }
  if (c.req.query('status')) { w.push('q.status=?'); b.push(c.req.query('status')); }
  if (c.req.query('q')) { w.push('v.body LIKE ?'); b.push(`%${c.req.query('q')}%`); }
  const limit = Math.min(Math.max(Number(c.req.query('limit')) || 50, 1), 200), offset = Math.max(Number(c.req.query('offset')) || 0, 0);
  const [items, cnt] = await Promise.all([
    loadQuestions(c.env, w.join(' AND '), b, { limit, offset }),
    c.env.DB.prepare(`SELECT COUNT(*) n FROM questions q JOIN question_versions v ON v.id=q.current_version_id WHERE ${w.join(' AND ')}`).bind(...b).first(),
  ]);
  return c.json({ items, total: cnt.n, limit, offset });
});

questionRoutes.post('/', async (c) => {
  const q = await c.req.json();
  if (!can(c.get('user'), editPerm(q.section))) return c.json({ error: 'Недостаточно прав' }, 403);
  return c.json(await saveQuestion(c.env, q));
});

questionRoutes.put('/:id', async (c) => {
  const q = await c.req.json();
  if (!can(c.get('user'), editPerm(q.section))) return c.json({ error: 'Недостаточно прав' }, 403);
  return c.json(await saveQuestion(c.env, q, Number(c.req.param('id'))));
});

questionRoutes.delete('/:id', async (c) => {
  const id = Number(c.req.param('id'));
  const q = await c.env.DB.prepare('SELECT section FROM questions WHERE id=?').bind(id).first();
  if (!q) return c.json({ ok: true });
  if (!can(c.get('user'), editPerm(q.section))) return c.json({ error: 'Недостаточно прав' }, 403);
  const used = await c.env.DB.prepare('SELECT 1 FROM attempt_items ai JOIN question_versions v ON v.id=ai.question_version_id WHERE v.question_id=? LIMIT 1').bind(id).first();
  if (used) {
    await c.env.DB.prepare("UPDATE questions SET status='unpublished' WHERE id=?").bind(id).run();
    return c.json({ ok: true, note: 'Вопрос уже использовался в попытках — снят с публикации, история сохранена' });
  }
  await c.env.DB.prepare('UPDATE questions SET current_version_id=NULL WHERE id=?').bind(id).run();
  await c.env.DB.prepare('DELETE FROM question_versions WHERE question_id=?').bind(id).run();
  await c.env.DB.prepare('DELETE FROM questions WHERE id=?').bind(id).run();
  return c.json({ ok: true });
});
