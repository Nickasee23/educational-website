import { Hono } from 'hono';
import { requireAuth, can } from './auth.js';
import { grade, publicBody, summarize, pickFootball, testWindow, combineManual, attemptDeadline } from './grading.js';
import { docRoleMap, docAccessibleFor, documentsBase, groupsAll } from './content.js';
import { footballPool, isFootballStaff, testCount } from './football.js';
import { J, nowIso } from './util.js';

export const testingRoutes = new Hono();
testingRoutes.use('*', requireAuth());

// Создание попытки: 1 обращение к D1 (2 оператора в пакете). Версии вопросов и порядок фиксируются прямо в SQL через json_each,
// без выборки версий в воркер и без вставки по одной строке (раньше — 1 + 1 + N запросов).
// Правило времени (замечания 28.11): N выданных вопросов = N минут на всю попытку. Срок хранится на сервере (deadline_at),
// поэтому переживает перезагрузку страницы; по истечении ответы сохраняются и попытка завершается (при запросе или cron).
// Для футбола срок — не позже закрытия теста.
async function createAttempt(env, { title, section, user_id, test_id = null, test_version = null, match_id = null, position_id = null, pass_pct = 70, closes_at = null, mode = 'practice', weights = null }, qids) {
  const deadline_at = attemptDeadline(qids.length, closes_at);
  const [ar] = await env.DB.batch([
    env.DB.prepare('INSERT INTO attempts (test_id, test_version, title, section, user_id, match_id, position_id, pass_pct, deadline_at, time_limit_sec, mode) VALUES (?,?,?,?,?,?,?,?,?,?,?) RETURNING *')
      .bind(test_id, test_version, title, section, user_id, match_id, position_id, pass_pct, deadline_at, qids.length * 60, mode),
    env.DB.prepare(`INSERT INTO attempt_items (attempt_id, idx, question_version_id, max_points)
      SELECT (SELECT last_insert_rowid()), CAST(j.key AS INTEGER), v.id, COALESCE(json_extract(?2, '$.' || q.difficulty), v.max_points) FROM json_each(?1) j
      JOIN questions q ON q.id=j.value JOIN question_versions v ON v.id=q.current_version_id`).bind(JSON.stringify(qids), JSON.stringify(weights || {})),
  ]);
  return ar.results[0];
}

// Доступные пользователю вопросы метро: права на документы — из кэша (0 запросов), случайная выборка — в SQL (не тянем все id в воркер)
async function metroQuestionIds(env, user, docIds, difficulty, count) {
  const roleMap = await docRoleMap({ env });
  const allowed = docIds.filter((id) => docAccessibleFor(user, roleMap, id));
  if (!allowed.length) return [];
  const { results } = await env.DB.prepare(`SELECT q.id FROM questions q JOIN documents d ON d.id=q.document_id
    WHERE q.status='published' AND q.ticket_id IS NULL AND d.status='published' AND q.document_id IN (SELECT value FROM json_each(?)) ${difficulty ? 'AND q.difficulty=?' : ''}
    ORDER BY RANDOM() LIMIT ?`).bind(JSON.stringify(allowed), ...(difficulty ? [difficulty] : []), count).all();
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
    const docs = (await documentsBase(c, 'pub')).items; // из кэша: названия и список опубликованных документов без запросов к D1
    if (b.kind === 'doc') { docIds = [Number(b.doc_id)]; const d = docs.find((x) => x.id === docIds[0]); title = `Тест: ${d?.code || ''} ${d?.title || ''}`.trim(); }
    if (b.kind === 'docs') { docIds = (b.doc_ids || []).map(Number); title = `Тест по ${docIds.length} документам`; }
    if (b.kind === 'group') { const g = (await groupsAll(c)).find((x) => x.id === Number(b.group_id)); docIds = g?.doc_ids || []; title = `Групповой тест: ${g?.title || ''}`; }
    if (b.kind === 'all') { docIds = docs.map((d) => d.id); title = 'Итоговый тест по всем материалам'; }
    const ids = await metroQuestionIds(env, u, docIds, b.difficulty, count);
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
    // «Проверь себя» теперь устный режим без попытки и оценки (на клиенте); здесь — только сдача с таймером и автопроверкой
    const mode = 'exam';
    const a = await createAttempt(env, { title: `${t.title} — сдача`, section: 'metro', user_id: u.id, mode }, ids);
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
    const [pool, seenR] = await Promise.all([
      footballPool(env, cfg),
      env.DB.prepare('SELECT DISTINCT v.question_id FROM attempt_items ai JOIN attempts a ON a.id=ai.attempt_id JOIN question_versions v ON v.id=ai.question_version_id WHERE a.user_id=?').bind(u.id).all(),
    ]);
    const pick = pickFootball(pool, seenR.results.map((r) => r.question_id), testCount(cfg));
    if (!pick.ok) return c.json({ error: `В банке не хватает ${pick.missing} вопросов — тест не может быть открыт` }, 400);
    const a = await createAttempt(env, { title: t.title, section: 'football', user_id: u.id, test_id: t.id, test_version: t.version || 1, match_id: cfg.match_id, position_id: asg.position_id, pass_pct: Number(cfg.pass_pct) || 70, closes_at: w.closes_at, mode: 'exam', weights: cfg.weights || null }, pick.ids);
    return c.json({ attempt_id: a.id });
  }
  return c.json({ error: 'Неизвестный вид теста' }, 400);
});

async function loadAttempt(env, id) {
  const [ar, ir] = await env.DB.batch([
    env.DB.prepare('SELECT a.*, u.full_name FROM attempts a JOIN users u ON u.id=a.user_id WHERE a.id=?').bind(id),
    env.DB.prepare(`SELECT ai.*, v.type, v.body, v.source_ref, v.question_id, q.document_id, d.code doc_code FROM attempt_items ai
      JOIN question_versions v ON v.id=ai.question_version_id JOIN questions q ON q.id=v.question_id LEFT JOIN documents d ON d.id=q.document_id
      WHERE ai.attempt_id=? ORDER BY ai.idx`).bind(id),
  ]);
  const a = ar.results[0];
  if (!a) return null;
  a.items = ir.results.map((it) => ({ ...it, body: J(it.body, {}), answer: J(it.answer, null) }));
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
    const done = await finalizeAttempt(c.env, a.id);
    return c.json(attemptView(done || (await loadAttempt(c.env, a.id))));
  }
  return c.json(await attemptView(a));
});

function attemptView(a) {
  const open = a.status === 'in_progress';
  const s = summarize(a.items);
  return {
    attempt: { id: a.id, title: a.title, section: a.section, status: a.status, mode: a.mode, started_at: a.started_at, submitted_at: a.submitted_at, deadline_at: a.deadline_at, time_limit_sec: a.time_limit_sec, server_now: nowIso(), pass_pct: a.pass_pct, user_id: a.user_id, full_name: a.full_name, match_id: a.match_id, position_id: a.position_id },
    result: open ? null : { ...s, passed: !s.pending && s.pct >= a.pass_pct },
    items: a.items.map((it) => ({
      id: it.id, idx: it.idx, type: it.type, source_ref: it.source_ref, doc_code: it.doc_code, document_id: it.document_id, max_points: it.max_points, answer: it.answer,
      body: open ? publicBody(it.type, it.body, a.id * 1000 + it.idx) : it.body,
      ...(open ? {} : { auto_points: it.auto_points, manual_points: it.manual_points, needs_review: !!it.needs_review, review_comment: it.review_comment, skipped: !!it.skipped }),
    })),
  };
}

// Сохранение ответов одним оператором (раньше — по оператору на каждый вопрос)
const saveAnswersStmt = (env, attemptId, answers) => env.DB.prepare(`UPDATE attempt_items SET answer=x.a FROM
  (SELECT CAST(json_extract(value,'$.i') AS INTEGER) i, json_extract(value,'$.a') a FROM json_each(?)) x
  WHERE attempt_items.attempt_id=? AND attempt_items.idx=x.i AND attempt_items.answer IS NOT x.a`)
  .bind(JSON.stringify(Object.entries(answers || {}).map(([i, v]) => ({ i: Number(i), a: JSON.stringify(v) }))), attemptId);


testingRoutes.put('/attempts/:id/answers', async (c) => {
  const a = await c.env.DB.prepare('SELECT id, user_id, status, deadline_at FROM attempts WHERE id=?').bind(Number(c.req.param('id'))).first();
  if (!a || a.user_id !== c.get('user').id) return c.json({ error: 'Попытка не найдена' }, 404);
  if (a.status !== 'in_progress') return c.json({ error: 'Попытка уже завершена' }, 409);
  const { answers } = await c.req.json();
  // небольшой запас (15 с) на сетевую задержку: последние ответы, отправленные в момент окончания, сохраняются
  if (a.deadline_at && Date.parse(a.deadline_at) + 15000 <= Date.now()) { await finalizeAttempt(c.env, a.id); return c.json({ error: 'Время вышло — попытка завершена, сохранённые ответы учтены', finalized: true }, 409); }
  if (Object.keys(answers || {}).length) await saveAnswersStmt(c.env, a.id, answers).run();
  if (a.deadline_at && Date.parse(a.deadline_at) <= Date.now()) { const done = await finalizeAttempt(c.env, a.id); return c.json({ ok: true, finalized: true, ...(done ? attemptView(done) : {}) }); }
  return c.json({ ok: true, saved_at: nowIso() });
});

testingRoutes.post('/attempts/:id/submit', async (c) => {
  const id = Number(c.req.param('id'));
  const a = await c.env.DB.prepare('SELECT id, user_id, status, deadline_at FROM attempts WHERE id=?').bind(id).first();
  if (!a || a.user_id !== c.get('user').id) return c.json({ error: 'Попытка не найдена' }, 404);
  if (a.status === 'in_progress') {
    const late = a.deadline_at && Date.parse(a.deadline_at) + 15000 <= Date.now(); // ответы, отправленные в момент окончания, учитываются
    const { answers } = await c.req.json().catch(() => ({}));
    if (answers && !late && Object.keys(answers).length) await saveAnswersStmt(c.env, id, answers).run();
    const done = await finalizeAttempt(c.env, id);
    if (done) return c.json(attemptView(done));
  }
  return c.json(attemptView(await loadAttempt(c.env, id)));
});

/** Проверить и закрыть попытку (вызывается при сдаче, по истечении времени и из cron). */
export async function finalizeAttempt(env, id) {
  const a = await loadAttempt(env, id);
  if (!a || a.status !== 'in_progress') return null;
  const rows = [];
  for (const it of a.items) {
    const g = grade(it.type, it.body, it.answer, it.max_points);
    it.auto_points = g.auto; it.needs_review = g.review ? 1 : 0; it.manual_points = null; it.skipped = g.skipped ? 1 : 0;
    rows.push({ id: it.id, a: g.auto, r: it.needs_review, s: it.skipped });
  }
  const s = summarize(a.items);
  a.status = s.pending ? 'pending_review' : 'graded'; a.score = s.score; a.max_score = s.max; a.submitted_at = nowIso();
  // оценки всех вопросов — одним оператором + итог попытки; всё в одном пакете (раньше — N+1 операторов)
  await env.DB.batch([
    env.DB.prepare(`UPDATE attempt_items SET auto_points=x.a, needs_review=x.r, skipped=x.s FROM
      (SELECT json_extract(value,'$.id') id, json_extract(value,'$.a') a, json_extract(value,'$.r') r, json_extract(value,'$.s') s FROM json_each(?)) x
      WHERE attempt_items.id=x.id`).bind(JSON.stringify(rows)),
    env.DB.prepare('UPDATE attempts SET status=?, score=?, max_score=?, submitted_at=? WHERE id=?').bind(a.status, a.score, a.max_score, a.submitted_at, id),
  ]);
  return a;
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
  // права супервайзера — одной выборкой на всю очередь (раньше — запрос на каждую строку)
  let scoped = null;
  if (!can(u, 'football.review') && can(u, 'football.scoped_review')) {
    const { results: my } = await c.env.DB.prepare("SELECT match_id, position_id FROM assignments WHERE user_id=? AND role IN ('supervisor','manager')").bind(u.id).all();
    scoped = new Set(my.map((m) => `${m.match_id}:${m.position_id}`));
  }
  const ok = (r) => r.section === 'metro' ? can(u, 'metro.review') : can(u, 'football.review') || (scoped ? scoped.has(`${r.match_id}:${r.position_id}`) : false);
  return c.json({ items: results.filter(ok).map((r) => ({ ...r, body: J(r.body, {}), answer: J(r.answer, null) })) });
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
  const { results } = await env.DB.prepare('SELECT max_points, needs_review, manual_points, auto_points FROM attempt_items WHERE attempt_id=?').bind(id).all();
  const s = summarize(results);
  await env.DB.prepare('UPDATE attempts SET status=?, score=?, max_score=? WHERE id=?').bind(s.pending ? 'pending_review' : 'graded', s.score, s.max, id).run();
}

export { isFootballStaff };
