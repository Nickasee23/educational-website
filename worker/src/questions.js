import { Hono } from 'hono';
import { requireAuth, can } from './auth.js';
import { validateQuestion, QUESTION_TYPES, AUTO_TYPES, checkKey } from './grading.js';
import { J } from './util.js';

const editPerm = (section) => (section === 'football' ? 'football.edit' : 'metro.edit');

export async function loadQuestions(env, where, binds, { limit = null, offset = 0 } = {}) {
  const { results } = await env.DB.prepare(
    `SELECT q.id, q.section, q.document_id, q.ticket_id, q.topic, q.difficulty, q.status, q.is_sample, q.ai_generated, q.ext_key, q.created_at,
       v.type, v.body, v.max_points, v.source_ref, v.version, d.code doc_code, d.title doc_title
     FROM questions q JOIN question_versions v ON v.id=q.current_version_id LEFT JOIN documents d ON d.id=q.document_id
     WHERE ${where} ORDER BY q.id${limit ? ' LIMIT ? OFFSET ?' : ''}`).bind(...binds, ...(limit ? [limit, offset] : [])).all();
  return results.map((r) => ({ ...r, body: J(r.body, {}) }));
}

/** Создать или обновить вопрос. Если изменилась суть — новая версия (старые попытки не меняются). */
export async function saveQuestion(env, q, existingId = null) {
  const errors = validateQuestion(q.type, q.body || {});
  // футбол: публикуются только автопроверяемые вопросы (результат участнику — сразу, без ручной проверки)
  if (q.section === 'football' && !AUTO_TYPES.has(q.type)) errors.push('В футбольных тестах публикуются только автопроверяемые вопросы (развёрнутый ответ превратите в серию проверяемых)');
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
  }
  // обновление карточки и чтение текущей версии — одним пакетом
  const curStmt = env.DB.prepare('SELECT v.id, v.version, v.type, v.body, v.max_points, v.source_ref FROM questions q LEFT JOIN question_versions v ON v.id=q.current_version_id WHERE q.id=?').bind(id);
  const res = existingId ? await env.DB.batch([
    // запись только если что-то поменялось (повторный импорт без изменений не тратит лимит записи D1)
    env.DB.prepare(`UPDATE questions SET section=?1, document_id=?2, ticket_id=?3, topic=?4, difficulty=?5, status=?6 WHERE id=?7
      AND (section IS NOT ?1 OR document_id IS NOT ?2 OR ticket_id IS NOT ?3 OR topic IS NOT ?4 OR difficulty IS NOT ?5 OR status IS NOT ?6)`)
      .bind(q.section || 'metro', q.document_id || null, q.ticket_id || null, q.topic || null, q.difficulty || 'medium', status, id), curStmt]) : [null, { results: [null] }];
  const cur = res[1].results[0];
  if (!cur?.id || cur.type !== q.type || cur.body !== body || Number(cur.max_points) !== max || (cur.source_ref || '') !== (q.source_ref || '')) {
    // новая версия и ссылка на неё — одним пакетом; старые попытки ссылаются на прежние версии (история сохраняется)
    await env.DB.batch([
      env.DB.prepare('INSERT INTO question_versions (question_id, version, type, body, max_points, source_ref) VALUES (?,?,?,?,?,?)').bind(id, (cur?.version || 0) + 1, q.type, body, max, q.source_ref || null),
      env.DB.prepare('UPDATE questions SET current_version_id=(SELECT MAX(id) FROM question_versions WHERE question_id=?1) WHERE id=?1').bind(id),
    ]);
  }
  return { id, status, errors };
}

export const questionRoutes = new Hono();
questionRoutes.use('*', requireAuth());

questionRoutes.get('/types', (c) => c.json({ types: QUESTION_TYPES, auto: [...AUTO_TYPES] }));

// Проверка ключа на примерах ответов (ничего не сохраняет): {type, body, examples:[ответ…], max_points}
questionRoutes.post('/check-key', async (c) => {
  const b = await c.req.json();
  if (!can(c.get('user'), 'metro.edit') && !can(c.get('user'), 'football.edit')) return c.json({ error: 'Недостаточно прав' }, 403);
  const errors = validateQuestion(b.type, b.body || {});
  return c.json({ errors, auto: AUTO_TYPES.has(b.type), results: checkKey(b.type, b.body || {}, (b.examples || []).slice(0, 50), Number(b.max_points) || 1) });
});

questionRoutes.get('/', async (c) => {
  const section = c.req.query('section') || 'metro';
  if (!can(c.get('user'), editPerm(section))) return c.json({ error: 'Недостаточно прав' }, 403);
  const w = ['q.section=?'], b = [section];
  for (const f of ['document_id', 'ticket_id']) if (c.req.query(f)) { w.push(`q.${f}=?`); b.push(Number(c.req.query(f))); }
  if (c.req.query('status')) { w.push('q.status=?'); b.push(c.req.query('status')); }
  if (c.req.query('ids')) { w.push('q.id IN (SELECT value FROM json_each(?))'); b.push(JSON.stringify(c.req.query('ids').split(',').map(Number).filter(Boolean).slice(0, 300))); }
  if (c.req.query('difficulty')) { w.push('q.difficulty=?'); b.push(c.req.query('difficulty')); }
  if (c.req.query('topic')) { w.push('q.topic=?'); b.push(c.req.query('topic')); }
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
  await c.env.DB.batch([ // одним пакетом
    c.env.DB.prepare('UPDATE questions SET current_version_id=NULL WHERE id=?').bind(id),
    c.env.DB.prepare('DELETE FROM question_versions WHERE question_id=?').bind(id),
    c.env.DB.prepare('DELETE FROM questions WHERE id=?').bind(id),
  ]);
  return c.json({ ok: true });
});
