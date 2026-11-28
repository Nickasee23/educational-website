import { Hono } from 'hono';
import { requireAuth, can } from './auth.js';
import { grade, publicBody, summarize, pickFootball, pickRandom, testWindow, combineManual } from './grading.js';
import { docAccessible } from './media.js';
import { footballPool, isFootballStaff } from './football.js';
import { J, nowIso } from './util.js';

export const testingRoutes = new Hono();
testingRoutes.use('*', requireAuth());

async function createAttempt(env, { title, section, user_id, test_id = null, match_id = null, position_id = null, pass_pct = 70, deadline_at = null, mode = 'practice' }, qids) {
  const ph = qids.map(() => '?').join(',');
  const { results: vs } = await env.DB.prepare(`SELECT q.id qid, v.id vid, v.max_points FROM questions q JOIN question_versions v ON v.id=q.current_version_id WHERE q.id IN (${ph})`).bind(...qids).all();
  const byQ = Object.fromEntries(vs.map((v) => [v.qid, v]));
  const a = await env.DB.prepare('INSERT INTO attempts (test_id, title, section, user_id, match_id, position_id, pass_pct, deadline_at, mode) VALUES (?,?,?,?,?,?,?,?,?) RETURNING *')
    .bind(test_id, title, section, user_id, match_id, position_id, pass_pct, deadline_at, mode).first();
  // фиксируем версии вопросов, порядок и веса на момент старта
  const stmts = qids.filter((q) => byQ[q]).map((q, i) => env.DB.prepare('INSERT INTO attempt_items (attempt_id, idx, question_version_id, max_points) VALUES (?,?,?,?)').bind(a.id, i, byQ[q].vid, byQ[q].max_points));
  for (let i = 0; i < stmts.length; i += 50) await env.DB.batch(stmts.slice(i, i + 50));
  return a;
}

async function metroQuestionIds(env, user, docIds, difficulty) {
  const allowed = [];
  for (const id of docIds) if (await docAccessible(env, user, id)) allowed.push(id);
  if (!allowed.length) return [];
  const ph = allowed.map(() => '?').join(',');
  const { results } = await env.DB.prepare(`SELECT q.id FROM questions q JOIN documents d ON d.id=q.document_id WHERE q.status='published' AND q.ticket_id IS NULL AND d.status='published' AND q.document_id IN (${ph}) ${difficulty ? 'AND q.difficulty=?' : ''}`)
    .bind(...allowed, ...(difficulty ? [difficulty] : [])).all();
  return results.map((r) => r.id);
}

// Начать попытку
testingRoutes.post('/start', async (c) => {
  const u = c.get('user');
  const b = await c.req.json();
  const env = c.env;
  const count = Math.min(Math.max(Number(b.count) || 20, 1), 300);

  if (['doc', 'docs', 'group', 'all'].includes(b.kind)) {
    if (!u.sections.has('metro')) return c.json({ error: 'Нет доступа к разделу «Метрополитен»' }, 403);
    let docIds = [], title = 'Тест';
    if (b.kind === 'doc') { docIds = [Number(b.doc_id)]; const d = await env.DB.prepare('SELECT code, title FROM documents WHERE id=?').bind(docIds[0]).first(); title = `Тест: ${d?.code || ''} ${d?.title || ''}`.trim(); }
    if (b.kind === 'docs') { docIds = (b.doc_ids || []).map(Number); title = `Тест по ${docIds.length} документам`; }
    if (b.kind === 'group') { const g = await env.DB.prepare('SELECT * FROM doc_groups WHERE id=?').bind(Number(b.group_id)).first(); docIds = J(g?.doc_ids, []); title = `Групповой тест: ${g?.title || ''}`; }
    if (b.kind === 'all') { docIds = (await env.DB.prepare("SELECT id FROM documents WHERE status='published'").all()).results.map((r) => r.id); title = 'Итоговый тест по всем материалам'; }
    const ids = pickRandom(await metroQuestionIds(env, u, docIds, b.difficulty), count);
    if (!ids.length) return c.json({ error: 'По выбранным материалам пока нет опубликованных вопросов' }, 400);
    const a = await createAttempt(env, { title, section: 'metro', user_id: u.id, pass_pct: Number(b.pass_pct) || 70, mode: 'practice' }, ids);
    return c.json({ attempt_id: a.id });
  }

  if (b.kind === 'ticket' || b.kind === 'random_ticket') {
    if (!u.sections.has('metro')) return c.json({ error: 'Нет доступа к разделу «Метрополитен»' }, 403);
    let t;
    if (b.kind === 'random_ticket') t = await env.DB.prepare("SELECT * FROM tickets WHERE status='published' ORDER BY RANDOM() LIMIT 1").first();
    else t = await env.DB.prepare("SELECT * FROM tickets WHERE id=? AND status='published'").bind(Number(b.ticket_id)).first();
    if (!t) return c.json({ error: 'Билет не найден' }, 404);
    const ids = (await env.DB.prepare("SELECT id FROM questions WHERE ticket_id=? AND status='published' ORDER BY id").bind(t.id).all()).results.map((r) => r.id);
    if (!ids.length) return c.json({ error: 'В билете пока нет вопросов' }, 400);
    const mode = b.kind === 'random_ticket' ? 'exam' : b.mode === 'exam' ? 'exam' : 'check';
    const a = await createAttempt(env, { title: `${t.title}${mode === 'exam' ? ' — сдача' : ' — проверь себя'}`, section: 'metro', user_id: u.id, mode }, ids);
    return c.json({ attempt_id: a.id, ticket: t });
  }

  if (b.kind === 'test') {
    const t = await env.DB.prepare('SELECT * FROM tests WHERE id=?').bind(Number(b.test_id)).first();
    if (!t || t.status !== 'published') return c.json({ error: 'Тест недоступен' }, 404);
    const cfg = J(t.config, {});
    if (t.section !== 'football') return c.json({ error: 'Неизвестный тип теста' }, 400);
    const now = nowIso();
    const { results: asgs } = await env.DB.prepare('SELECT * FROM assignments WHERE user_id=? AND match_id=? AND starts_at<=? AND ends_at>?').bind(u.id, cfg.match_id, now, now).all();
    const asg = asgs.find((a) => (cfg.position_ids || []).includes(a.position_id));
    if (!asg) return c.json({ error: 'Тест доступен только участникам назначенных позиций этого матча в период назначения' }, 403);
    const w = testWindow(cfg);
    if (!w.open) return c.json({ error: w.reason, opens_at: w.opens_at }, 403);
    const resume = await env.DB.prepare("SELECT id FROM attempts WHERE test_id=? AND user_id=? AND status='in_progress'").bind(t.id, u.id).first();
    if (resume) return c.json({ attempt_id: resume.id, resumed: true });
    const pool = await footballPool(env, cfg);
    const { results: seenRows } = await env.DB.prepare('SELECT DISTINCT v.question_id FROM attempt_items ai JOIN attempts a ON a.id=ai.attempt_id JOIN question_versions v ON v.id=ai.question_version_id WHERE a.user_id=?').bind(u.id).all();
    const pick = pickFootball(pool, seenRows.map((r) => r.question_id), Number(cfg.count) || 20);
    if (!pick.ok) return c.json({ error: `В банке не хватает ${pick.missing} вопросов — тест не может быть открыт` }, 400);
    const a = await createAttempt(env, { title: t.title, section: 'football', user_id: u.id, test_id: t.id, match_id: cfg.match_id, position_id: asg.position_id, pass_pct: Number(cfg.pass_pct) || 70, deadline_at: w.closes_at, mode: 'exam' }, pick.ids);
    return c.json({ attempt_id: a.id });
  }
  return c.json({ error: 'Неизвестный вид теста' }, 400);
});

async function loadAttempt(env, id) {
  const a = await env.DB.prepare('SELECT a.*, u.full_name FROM attempts a JOIN users u ON u.id=a.user_id WHERE a.id=?').bind(id).first();
  if (!a) return null;
  const { results: items } = await env.DB.prepare(
    `SELECT ai.*, v.type, v.body, v.source_ref, v.question_id, q.document_id, d.code doc_code FROM attempt_items ai
     JOIN question_versions v ON v.id=ai.question_version_id JOIN questions q ON q.id=v.question_id LEFT JOIN documents d ON d.id=q.document_id
     WHERE ai.attempt_id=? ORDER BY ai.idx`).bind(id).all();
  a.items = items.map((it) => ({ ...it, body: J(it.body, {}), answer: J(it.answer, null) }));
  return a;
}

export async function canSeeAttempt(env, user, a) {
  if (a.user_id === user.id) return true;
  if (a.section === 'metro') return can(user, 'metro.results') || can(user, 'metro.review');
  if (can(user, 'football.results') || can(user, 'football.review')) return true;
  if (can(user, 'football.scoped_results') || can(user, 'football.scoped_review')) {
    const r = await env.DB.prepare("SELECT 1 FROM assignments WHERE user_id=? AND match_id=? AND position_id=? AND role IN ('supervisor','manager')").bind(user.id, a.match_id, a.position_id).first();
    return !!r;
  }
  return false;
}

testingRoutes.get('/attempts/:id', async (c) => {
  const a = await loadAttempt(c.env, Number(c.req.param('id')));
  if (!a || !(await canSeeAttempt(c.env, c.get('user'), a))) return c.json({ error: 'Попытка не найдена' }, 404);
  if (a.status === 'in_progress' && a.deadline_at && Date.parse(a.deadline_at) <= Date.now()) {
    await finalizeAttempt(c.env, a.id);
    return c.json(await attemptView(await loadAttempt(c.env, a.id)));
  }
  return c.json(await attemptView(a));
});

function attemptView(a) {
  const open = a.status === 'in_progress';
  const s = summarize(a.items);
  return {
    attempt: { id: a.id, title: a.title, section: a.section, status: a.status, mode: a.mode, started_at: a.started_at, submitted_at: a.submitted_at, deadline_at: a.deadline_at, pass_pct: a.pass_pct, user_id: a.user_id, full_name: a.full_name, match_id: a.match_id, position_id: a.position_id },
    result: open ? null : { ...s, passed: !s.pending && s.pct >= a.pass_pct },
    items: a.items.map((it) => ({
      id: it.id, idx: it.idx, type: it.type, source_ref: it.source_ref, doc_code: it.doc_code, document_id: it.document_id, max_points: it.max_points, answer: it.answer,
      body: open ? publicBody(it.type, it.body, a.id * 1000 + it.idx) : it.body,
      ...(open ? {} : { auto_points: it.auto_points, manual_points: it.manual_points, needs_review: !!it.needs_review, review_comment: it.review_comment, skipped: !!it.skipped }),
    })),
  };
}

testingRoutes.put('/attempts/:id/answers', async (c) => {
  const a = await c.env.DB.prepare('SELECT * FROM attempts WHERE id=?').bind(Number(c.req.param('id'))).first();
  if (!a || a.user_id !== c.get('user').id) return c.json({ error: 'Попытка не найдена' }, 404);
  if (a.status !== 'in_progress') return c.json({ error: 'Попытка уже завершена' }, 409);
  if (a.deadline_at && Date.parse(a.deadline_at) <= Date.now()) { await finalizeAttempt(c.env, a.id); return c.json({ error: 'Время вышло — попытка завершена, сохранённые ответы учтены', finalized: true }, 409); }
  const { answers } = await c.req.json();
  const stmts = Object.entries(answers || {}).map(([idx, val]) => c.env.DB.prepare('UPDATE attempt_items SET answer=? WHERE attempt_id=? AND idx=?').bind(JSON.stringify(val), a.id, Number(idx)));
  if (stmts.length) await c.env.DB.batch(stmts);
  return c.json({ ok: true, saved_at: nowIso() });
});

testingRoutes.post('/attempts/:id/submit', async (c) => {
  const id = Number(c.req.param('id'));
  const a = await c.env.DB.prepare('SELECT * FROM attempts WHERE id=?').bind(id).first();
  if (!a || a.user_id !== c.get('user').id) return c.json({ error: 'Попытка не найдена' }, 404);
  if (a.status === 'in_progress') {
    const late = a.deadline_at && Date.parse(a.deadline_at) <= Date.now();
    const { answers } = await c.req.json().catch(() => ({}));
    if (answers && !late) {
      const stmts = Object.entries(answers).map(([idx, val]) => c.env.DB.prepare('UPDATE attempt_items SET answer=? WHERE attempt_id=? AND idx=?').bind(JSON.stringify(val), id, Number(idx)));
      if (stmts.length) await c.env.DB.batch(stmts);
    }
    await finalizeAttempt(c.env, id);
  }
  return c.json(attemptView(await loadAttempt(c.env, id)));
});

/** Проверить и закрыть попытку (вызывается при сдаче, по истечении времени и из cron). */
export async function finalizeAttempt(env, id) {
  const a = await loadAttempt(env, id);
  if (!a || a.status !== 'in_progress') return;
  const stmts = [];
  for (const it of a.items) {
    const g = grade(it.type, it.body, it.answer, it.max_points);
    it.auto_points = g.auto; it.needs_review = g.review ? 1 : 0; it.manual_points = null;
    stmts.push(env.DB.prepare('UPDATE attempt_items SET auto_points=?, needs_review=?, skipped=? WHERE id=?').bind(g.auto, g.review ? 1 : 0, g.skipped ? 1 : 0, it.id));
  }
  const s = summarize(a.items);
  stmts.push(env.DB.prepare('UPDATE attempts SET status=?, score=?, max_score=?, submitted_at=? WHERE id=?').bind(s.pending ? 'pending_review' : 'graded', s.score, s.max, nowIso(), id));
  for (let i = 0; i < stmts.length; i += 50) await env.DB.batch(stmts.slice(i, i + 50));
}

export async function finalizeExpired(env) {
  const { results } = await env.DB.prepare("SELECT id FROM attempts WHERE status='in_progress' AND deadline_at IS NOT NULL AND deadline_at<=?").bind(nowIso()).all();
  for (const r of results) await finalizeAttempt(env, r.id);
  return results.length;
}

// История обучения
testingRoutes.get('/my', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT id, title, section, status, score, max_score, pass_pct, started_at, submitted_at, mode FROM attempts WHERE user_id=? ORDER BY id DESC LIMIT 500').bind(c.get('user').id).all();
  return c.json({ items: results });
});

// ===== Ручная проверка =====
testingRoutes.get('/review/queue', async (c) => {
  const u = c.get('user');
  const { results } = await c.env.DB.prepare(
    `SELECT ai.id item_id, ai.idx, ai.answer, ai.max_points, ai.auto_points, v.type, v.body, v.source_ref, a.id attempt_id, a.title, a.section, a.match_id, a.position_id, a.submitted_at, u.full_name,
       m.title match_title, p.title position_title
     FROM attempt_items ai JOIN attempts a ON a.id=ai.attempt_id JOIN users u ON u.id=a.user_id JOIN question_versions v ON v.id=ai.question_version_id
     LEFT JOIN matches m ON m.id=a.match_id LEFT JOIN positions p ON p.id=a.position_id
     WHERE ai.needs_review=1 AND ai.manual_points IS NULL AND a.status='pending_review' ORDER BY a.submitted_at LIMIT 300`).all();
  const out = [];
  for (const r of results) if (await canReview(c.env, u, r)) out.push({ ...r, body: J(r.body, {}), answer: J(r.answer, null) });
  return c.json({ items: out });
});

async function canReview(env, u, a) {
  if (a.section === 'metro') return can(u, 'metro.review');
  if (can(u, 'football.review')) return true;
  if (can(u, 'football.scoped_review')) {
    return !!(await env.DB.prepare("SELECT 1 FROM assignments WHERE user_id=? AND match_id=? AND position_id=? AND role IN ('supervisor','manager')").bind(u.id, a.match_id, a.position_id).first());
  }
  return false;
}

testingRoutes.post('/review/items/:id', async (c) => {
  const u = c.get('user');
  const itemId = Number(c.req.param('id'));
  const { points, comment } = await c.req.json();
  const it = await c.env.DB.prepare('SELECT ai.*, a.section, a.match_id, a.position_id, v.type, v.body FROM attempt_items ai JOIN attempts a ON a.id=ai.attempt_id JOIN question_versions v ON v.id=ai.question_version_id WHERE ai.id=?').bind(itemId).first();
  if (!it || !(await canReview(c.env, u, it))) return c.json({ error: 'Нет доступа' }, 403);
  const body = J(it.body, {});
  const manualMax = it.type === 'case_map' ? it.max_points - Number(body.point_points ?? it.max_points / 2) : it.max_points;
  const p = Number(points);
  if (Number.isNaN(p) || p < 0 || p > manualMax) return c.json({ error: `Баллы от 0 до ${manualMax}` }, 400);
  await c.env.DB.prepare('UPDATE attempt_items SET manual_points=?, review_comment=?, reviewed_by=? WHERE id=?').bind(combineManual(it.type, body, it.auto_points, p, it.max_points), comment || null, u.id, itemId).run();
  await recomputeAttempt(c.env, it.attempt_id);
  return c.json({ ok: true });
});

export async function recomputeAttempt(env, id) {
  const { results } = await env.DB.prepare('SELECT * FROM attempt_items WHERE attempt_id=?').bind(id).all();
  const s = summarize(results);
  await env.DB.prepare('UPDATE attempts SET status=?, score=?, max_score=? WHERE id=?').bind(s.pending ? 'pending_review' : 'graded', s.score, s.max, id).run();
}

export { isFootballStaff };
