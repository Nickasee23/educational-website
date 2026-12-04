import { Hono } from 'hono';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { requireAuth, can } from './auth.js';
import { J, fmtEkb, nowIso } from './util.js';
import { kvPutSoft, kvGetSoft } from './kvsafe.js';
import { renderReport } from './report-pdf.js';

export const reportRoutes = new Hono();
reportRoutes.use('*', requireAuth());

export const STATUS = { not_started: 'Не приступили', in_progress: 'Проходят', pending_review: 'Ждут проверки', graded: 'Получили итог' };

async function scope(env, user, test, positionId) {
  const cfg = J(test.config, {});
  if (can(user, 'football.results') || can(user, 'reports.export') && can(user, 'football.view')) return { ok: true, positions: positionId ? [positionId] : cfg.position_ids || [] };
  if (can(user, 'football.scoped_results')) {
    const { results } = await env.DB.prepare("SELECT position_id FROM assignments WHERE user_id=? AND match_id=? AND role IN ('supervisor','manager')").bind(user.id, cfg.match_id).all();
    const mine = results.map((r) => r.position_id);
    const pos = positionId ? [positionId] : mine;
    if (!pos.length || pos.some((p) => !mine.includes(p))) return { ok: false };
    return { ok: true, positions: pos };
  }
  return { ok: false };
}

const pctOf = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null);
const ptsOf = (it) => Number(it.manual_points ?? it.auto_points ?? 0);

/** Правильный ответ текстом (для разбора вопросов) */
const ot = (x) => (x && typeof x === 'object' ? (x.text || (x.media_id ? '[изображение]' : '')) : x);
export function correctText(type, b) {
  const o = (b.options || []).map(ot);
  switch (type) {
    case 'single': return o[b.correct] ?? '—';
    case 'multi': return (b.correct || []).map((i) => o[i]).join('; ');
    case 'text': case 'fragment': return (b.accepted || []).join(' / ');
    case 'blanks': return (b.blanks || []).map((x, i) => `${i + 1}) ${(x || []).join(' / ')}`).join('; ');
    case 'number': return b.value !== undefined ? `${b.value}${b.tolerance ? ` ± ${b.tolerance}` : ''}${b.unit ? ` ${b.unit}` : ''}` : `от ${b.min} до ${b.max}${b.unit ? ` ${b.unit}` : ''}`;
    case 'slider': return Array.isArray(b.range) ? `${b.range[0]}–${b.range[1]}` : String(b.value);
    case 'order': return (b.items || []).join(' → ');
    case 'point': return 'точка в заданной зоне изображения';
    case 'match': return (b.pairs || []).map((p) => `${p.left} — ${p.right}`).join('; ');
    default: return b.reference || 'проверяется вручную по критериям';
  }
}
/** Ответ участника текстом */
export function givenText(type, b, a) {
  if (a === null || a === undefined || a === '' || (Array.isArray(a) && !a.length)) return '— (без ответа)';
  const o = (b.options || []).map(ot);
  if (type === 'match') return a.map((r, i) => `${(b.pairs || [])[i]?.left ?? i} — ${(b.pairs || [])[r]?.right ?? '—'}`).join('; ');
  if (type === 'single') return o[a] ?? String(a);
  if (type === 'multi') return a.map((i) => o[i] ?? i).join('; ');
  if (type === 'order') return a.map((i) => (b.items || [])[i] ?? i).join(' → ');
  if (type === 'blanks') return a.join('; ');
  if (type === 'point') return typeof a?.x === 'number' ? `точка (${Math.round(a.x * 100)}%, ${Math.round(a.y * 100)}%)` : '—';
  if (type === 'case_map') return `${typeof a?.point?.x === 'number' ? 'точка отмечена' : 'без точки'}; ${a?.text || ''}`;
  return String(a);
}

/**
 * Сводка по тесту. Все данные — одним пакетом запросов к D1 (раньше — запрос на каждого участника и позицию).
 * Повторные попытки: учитывается последняя (в отчёте это написано).
 * База статистики вопроса — только участники, которым этот вопрос был выдан в учитываемой (последней завершённой) попытке.
 */
export async function buildSummary(env, test, positions) {
  const cfg = J(test.config, {});
  const P = JSON.stringify(positions);
  const [mr, pr, ppl, atr] = await env.DB.batch([
    env.DB.prepare('SELECT id, title, teams, starts_at, venue, is_sample FROM matches WHERE id=?').bind(cfg.match_id ?? null),
    env.DB.prepare('SELECT id, title FROM positions WHERE id IN (SELECT value FROM json_each(?)) ORDER BY sort, title').bind(P),
    env.DB.prepare(`SELECT a.user_id, a.position_id, a.role, u.full_name FROM assignments a JOIN users u ON u.id=a.user_id
      WHERE a.match_id=? AND a.position_id IN (SELECT value FROM json_each(?)) AND a.role IN ('volunteer','teamlead') ORDER BY u.full_name`).bind(cfg.match_id ?? null, P),
    env.DB.prepare(`SELECT id, user_id, position_id, status, score, max_score, started_at, submitted_at, test_version FROM attempts
      WHERE test_id=? AND position_id IN (SELECT value FROM json_each(?)) ORDER BY id`).bind(test.id, P),
  ]);
  const last = new Map(), tries = new Map();
  for (const a of atr.results) { const k = `${a.user_id}:${a.position_id}`; last.set(k, a); tries.set(k, (tries.get(k) || 0) + 1); }
  const lastIds = [...last.values()].filter((a) => a.status !== 'in_progress').map((a) => a.id);
  const { results: items } = lastIds.length ? await env.DB.prepare(`SELECT ai.attempt_id, ai.idx, ai.answer, ai.max_points, ai.auto_points, ai.manual_points, ai.needs_review, ai.skipped,
      v.question_id, v.type, v.body FROM attempt_items ai JOIN question_versions v ON v.id=ai.question_version_id
      WHERE ai.attempt_id IN (SELECT value FROM json_each(?)) ORDER BY ai.attempt_id, ai.idx`).bind(JSON.stringify(lastIds)).all() : { results: [] };
  const passPct = Number(cfg.pass_pct ?? 70);
  const byAttempt = new Map();
  for (const it of items) { it.body = J(it.body, {}); it.answer = J(it.answer, null); (byAttempt.get(it.attempt_id) || byAttempt.set(it.attempt_id, []).get(it.attempt_id)).push(it); }

  const posTitle = Object.fromEntries(pr.results.map((p) => [p.id, p.title]));
  const rows = ppl.results.map((p) => {
    const k = `${p.user_id}:${p.position_id}`, at = last.get(k);
    const pct = at?.max_score ? pctOf(at.score, at.max_score) : null;
    const status = at?.status || 'not_started';
    return { user_id: p.user_id, full_name: p.full_name, role: p.role, position_id: p.position_id, position_title: posTitle[p.position_id] || '', status, score: at?.score ?? null, max: at?.max_score ?? null, pct,
      passed: status === 'graded' ? pct >= passPct : null, attempts: tries.get(k) || 0, started_at: at?.started_at || null, submitted_at: at?.submitted_at || null, attempt_id: at?.id || null,
      items: at ? (byAttempt.get(at.id) || []).map((it) => ({ idx: it.idx, question_id: it.question_id, type: it.type, text: it.body.text, given: givenText(it.type, it.body, it.answer), correct: correctText(it.type, it.body), points: ptsOf(it), max: it.max_points, pending: !!(it.needs_review && it.manual_points == null), skipped: !!it.skipped })) : [] };
  });
  const stat = (rs) => {
    const counts = Object.fromEntries(Object.keys(STATUS).map((k) => [k, rs.filter((r) => r.status === k).length]));
    const graded = rs.filter((r) => r.status === 'graded');
    return { assigned: rs.length, started: rs.filter((r) => r.status !== 'not_started').length, finished: counts.pending_review + counts.graded, counts,
      passed: graded.filter((r) => r.passed).length, avg_pct: graded.length ? Math.round((graded.reduce((s, r) => s + r.pct, 0) / graded.length) * 10) / 10 : null, preliminary: counts.pending_review > 0 };
  };
  // разбор вопросов: база — получившие вопрос
  const qs = new Map();
  for (const it of items) {
    let q = qs.get(it.question_id);
    if (!q) qs.set(it.question_id, (q = { question_id: it.question_id, type: it.type, text: it.body.text, correct_answer: correctText(it.type, it.body), options: it.body.options || null, issued: 0, correct: 0, partial: 0, wrong: 0, skipped: 0, pending: 0, dist: it.body.options ? it.body.options.map(() => 0) : null, answers: new Map() }));
    q.issued++;
    const p = ptsOf(it), pend = it.needs_review && it.manual_points == null;
    if (it.skipped) q.skipped++; else if (pend) q.pending++; else if (p >= it.max_points && it.max_points > 0) q.correct++; else if (p > 0) q.partial++; else q.wrong++;
    if (q.dist && it.answer !== null) for (const i of [].concat(it.answer)) if (q.dist[i] !== undefined) q.dist[i]++;
    if (!q.dist && !it.skipped && ['text', 'fragment', 'number', 'blanks', 'slider'].includes(it.type)) { const t = givenText(it.type, it.body, it.answer).toLowerCase().trim().slice(0, 80); q.answers.set(t, (q.answers.get(t) || 0) + 1); }
  }
  const questions = [...qs.values()].map((q) => ({ ...q, answers: [...q.answers.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([text, n]) => ({ text, n })),
    // индекс решаемости p = верно / получили вопрос (0 — никто не ответил верно, 1 — все). Для невыданных вопросов не считается.
    p: q.issued ? Math.round((q.correct / q.issued) * 100) / 100 : null, error_share: q.issued ? Math.round(((q.wrong + q.partial + q.skipped) / q.issued) * 1000) / 10 : null }))
    .sort((a, b) => (a.p ?? 1) - (b.p ?? 1));
  const top_errors = questions.filter((q) => q.issued && q.wrong + q.partial + q.skipped > 0).sort((a, b) => b.error_share - a.error_share || b.issued - a.issued).slice(0, 10)
    .map((q) => ({ question_id: q.question_id, text: q.text, n: q.wrong + q.partial + q.skipped, issued: q.issued, share: q.error_share }));
  return {
    test: { id: test.id, title: test.title, version: test.version || 1, level: cfg.difficulty || cfg.level || null, count: Number(cfg.count) || 20, pass_pct: passPct, opens_at: cfg.opens_at || null, closes_at: cfg.closes_at || null },
    match: mr.results[0] || null, generated_at: nowIso(),
    note: 'При нескольких попытках учитывается последняя. База статистики вопроса — участники, которым он был выдан. Индекс решаемости p = доля верных ответов среди получивших вопрос.',
    totals: stat(rows),
    positions: pr.results.map((p) => { const rs = rows.filter((r) => r.position_id === p.id); return { position: p, ...stat(rs), rows: rs.map(({ items, ...r }) => r) }; }),
    questions, top_errors, participants: rows,
  };
}

reportRoutes.get('/tests/:id/summary', async (c) => {
  const test = await c.env.DB.prepare('SELECT id, title, config, version FROM tests WHERE id=?').bind(Number(c.req.param('id'))).first();
  if (!test) return c.json({ error: 'Тест не найден' }, 404);
  const sc = await scope(c.env, c.get('user'), test, Number(c.req.query('position_id')) || null);
  if (!sc.ok) return c.json({ error: 'Нет доступа к результатам' }, 403);
  const sum = await buildSummary(c.env, test, sc.positions);
  if (!c.req.query('full')) delete sum.participants; // ответы по участникам — только в PDF или по ?full=1
  return c.json(sum);
});

// PDF всегда строится по текущим данным → после ручной проверки «предварительный» обновляется автоматически
reportRoutes.get('/tests/:id/pdf', async (c) => {
  const test = await c.env.DB.prepare('SELECT id, title, config, version FROM tests WHERE id=?').bind(Number(c.req.param('id'))).first();
  if (!test) return c.json({ error: 'Тест не найден' }, 404);
  const sc = await scope(c.env, c.get('user'), test, Number(c.req.query('position_id')) || null);
  if (!sc.ok) return c.json({ error: 'Нет доступа к отчёту' }, 403);
  const summary = await buildSummary(c.env, test, sc.positions);
  const bytes = await renderPdf(c.env, summary);
  return new Response(bytes, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="report-test-${test.id}.pdf"`, 'Cache-Control': 'no-store' } });
});

// Метро: результаты для руководства / инструкторов
reportRoutes.get('/attempts', async (c) => {
  const u = c.get('user');
  const section = c.req.query('section') || 'metro';
  if (!(section === 'metro' ? can(u, 'metro.results') : can(u, 'football.results'))) return c.json({ error: 'Недостаточно прав' }, 403);
  const limit = Math.min(Math.max(Number(c.req.query('limit')) || 50, 1), 200), offset = Math.max(Number(c.req.query('offset')) || 0, 0);
  const [l, n] = await c.env.DB.batch([
    c.env.DB.prepare(`SELECT a.id, a.title, a.status, a.score, a.max_score, a.pass_pct, a.submitted_at, a.started_at, u.full_name FROM attempts a JOIN users u ON u.id=a.user_id
      WHERE a.section=? ORDER BY a.id DESC LIMIT ? OFFSET ?`).bind(section, limit, offset),
    c.env.DB.prepare('SELECT COUNT(*) n FROM attempts WHERE section=?').bind(section),
  ]);
  return c.json({ items: l.results, total: n.results[0].n, limit, offset });
});

let fontMem = null; // шрифт в памяти изолята: повторные отчёты не читают KV
export async function loadFont(env) {
  if (fontMem) return fontMem;
  const key = 'sys:font:report.ttf'; // шрифт кэшируется в KV (~750 КБ)
  const hit = await kvGetSoft(env, key, 'arrayBuffer');
  if (hit) return (fontMem = hit);
  const url = env.PDF_FONT_URL || 'https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans.ttf';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Не удалось загрузить шрифт для PDF');
  const buf = await res.arrayBuffer();
  await kvPutSoft(env, key, buf); // кэш шрифта; без записи просто скачаем заново в следующий раз
  return (fontMem = buf);
}

export async function renderPdf(env, s) {
  return renderReport(env, s);
}
