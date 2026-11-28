import { Hono } from 'hono';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { requireAuth, can } from './auth.js';
import { J, fmtEkb, nowIso } from './util.js';

export const reportRoutes = new Hono();
reportRoutes.use('*', requireAuth());

const STATUS = { not_started: 'Не приступили', in_progress: 'Проходят', pending_review: 'Ждут проверки', graded: 'Получили итог' };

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

export async function buildSummary(env, test, positions) {
  const cfg = J(test.config, {});
  const match = await env.DB.prepare('SELECT * FROM matches WHERE id=?').bind(cfg.match_id).first();
  const out = { test: { id: test.id, title: test.title, level: cfg.level, pass_pct: cfg.pass_pct ?? 70 }, match, generated_at: nowIso(), positions: [] };
  for (const pid of positions) {
    const pos = await env.DB.prepare('SELECT * FROM positions WHERE id=?').bind(pid).first();
    const { results: people } = await env.DB.prepare("SELECT a.user_id, u.full_name, a.role FROM assignments a JOIN users u ON u.id=a.user_id WHERE a.match_id=? AND a.position_id=? AND a.role IN ('volunteer','teamlead') ORDER BY u.full_name").bind(cfg.match_id, pid).all();
    const rows = [];
    for (const p of people) {
      // при нескольких попытках берётся последняя
      const at = await env.DB.prepare('SELECT * FROM attempts WHERE test_id=? AND user_id=? AND position_id=? ORDER BY id DESC LIMIT 1').bind(test.id, p.user_id, pid).first();
      const pct = at?.max_score ? Math.round((at.score / at.max_score) * 1000) / 10 : null;
      rows.push({ full_name: p.full_name, role: p.role, status: at?.status || 'not_started', score: at?.score ?? null, max: at?.max_score ?? null, pct, submitted_at: at?.submitted_at || null, attempt_id: at?.id || null });
    }
    const counts = Object.fromEntries(Object.keys(STATUS).map((k) => [k, rows.filter((r) => r.status === k).length]));
    const graded = rows.filter((r) => r.status === 'graded');
    const passed = graded.filter((r) => r.pct >= (cfg.pass_pct ?? 70)).length;
    const avg = graded.length ? Math.round((graded.reduce((s, r) => s + r.pct, 0) / graded.length) * 10) / 10 : null;
    const ids = rows.map((r) => r.attempt_id).filter(Boolean);
    let errors = [];
    if (ids.length) {
      const { results } = await env.DB.prepare(
        `SELECT v.question_id, v.body, COUNT(*) n FROM attempt_items ai JOIN question_versions v ON v.id=ai.question_version_id
         WHERE ai.attempt_id IN (${ids.map(() => '?').join(',')}) AND COALESCE(ai.manual_points, ai.auto_points, 0) < ai.max_points
         GROUP BY v.question_id ORDER BY n DESC LIMIT 5`).bind(...ids).all();
      errors = results.map((r) => ({ text: J(r.body, {}).text, count: r.n }));
    }
    out.positions.push({ position: pos, assigned: rows.length, counts, passed, avg_pct: avg, preliminary: counts.pending_review > 0, rows, frequent_errors: errors, note: 'При нескольких попытках учитывается последняя.' });
  }
  return out;
}

reportRoutes.get('/tests/:id/summary', async (c) => {
  const test = await c.env.DB.prepare('SELECT * FROM tests WHERE id=?').bind(Number(c.req.param('id'))).first();
  if (!test) return c.json({ error: 'Тест не найден' }, 404);
  const sc = await scope(c.env, c.get('user'), test, Number(c.req.query('position_id')) || null);
  if (!sc.ok) return c.json({ error: 'Нет доступа к результатам' }, 403);
  return c.json(await buildSummary(c.env, test, sc.positions));
});

// PDF всегда строится по текущим данным → после ручной проверки «предварительный» обновляется автоматически
reportRoutes.get('/tests/:id/pdf', async (c) => {
  const test = await c.env.DB.prepare('SELECT * FROM tests WHERE id=?').bind(Number(c.req.param('id'))).first();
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

async function loadFont(env) {
  const key = 'sys:font:report.ttf'; // шрифт кэшируется в KV (~750 КБ)
  const hit = await env.KV.get(key, 'arrayBuffer');
  if (hit) return hit;
  const url = env.PDF_FONT_URL || 'https://cdn.jsdelivr.net/npm/dejavu-fonts-ttf@2.37.3/ttf/DejaVuSans.ttf';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Не удалось загрузить шрифт для PDF');
  const buf = await res.arrayBuffer();
  await env.KV.put(key, buf);
  return buf;
}

export async function renderPdf(env, s) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const font = await pdf.embedFont(await loadFont(env), { subset: true });
  const A4 = [595.28, 841.89], M = 40;
  let page, y;
  const newPage = () => { page = pdf.addPage(A4); y = A4[1] - M; };
  const text = (t, size = 10, color = rgb(0.1, 0.1, 0.12), x = M) => {
    if (y < M + size) newPage();
    page.drawText(String(t ?? ''), { x, y, size, font, color });
    y -= size + 5;
  };
  const wrap = (t, max = 95) => { const out = []; let line = ''; for (const w of String(t).split(' ')) { if ((line + ' ' + w).length > max) { out.push(line); line = w; } else line = line ? line + ' ' + w : w; } if (line) out.push(line); return out; };
  newPage();
  for (const p of s.positions) {
    if (y < A4[1] - M - 1) newPage();
    text('Учебный центр — отчёт по тесту', 16, rgb(0.04, 0.12, 0.23));
    if (p.preliminary) text('ПРЕДВАРИТЕЛЬНЫЙ: есть ответы, ожидающие ручной проверки', 10, rgb(0.75, 0.3, 0));
    text(`Матч: ${s.match?.title || ''}${s.match?.is_sample ? ' (Пример)' : ''}   Дата: ${fmtEkb(s.match?.starts_at)} (Екб)`, 10);
    text(`Позиция: ${p.position?.title}   Тест: ${s.test.title}   Уровень: ${s.test.level || '—'}`, 10);
    text(`Сформирован: ${fmtEkb(s.generated_at)} (Екатеринбург). ${p.note}`, 9, rgb(0.4, 0.4, 0.45));
    y -= 4;
    text(`Назначено: ${p.assigned}   Не приступили: ${p.counts.not_started}   Проходят: ${p.counts.in_progress}   Ждут проверки: ${p.counts.pending_review}   Итог: ${p.counts.graded}`, 10);
    text(`Преодолели порог (${s.test.pass_pct}%): ${p.passed}   Средний процент (только окончательно оценённые): ${p.avg_pct ?? '—'}`, 10);
    // полоса статусов
    const W = A4[0] - 2 * M; let x = M; const total = Math.max(1, p.assigned);
    const colors = { not_started: rgb(0.8, 0.8, 0.82), in_progress: rgb(0.35, 0.6, 0.95), pending_review: rgb(0.98, 0.7, 0.2), graded: rgb(0.2, 0.7, 0.4) };
    if (y < M + 20) newPage();
    for (const k of Object.keys(colors)) { const w = (W * p.counts[k]) / total; if (w > 0) page.drawRectangle({ x, y: y - 4, width: w, height: 12, color: colors[k] }); x += w; }
    y -= 22;
    const hc = rgb(0.3, 0.3, 0.35);
    [['ФИО', 0], ['Статус', 200], ['Баллы', 300], ['%', 370], ['Сдано (Екб)', 420]].forEach(([t, dx]) => page.drawText(t, { x: M + dx, y, size: 9, font, color: hc }));
    y -= 14;
    for (const r of p.rows) {
      if (y < M + 14) newPage();
      page.drawText(String(r.full_name).slice(0, 36), { x: M, y, size: 9, font });
      page.drawText(STATUS[r.status], { x: M + 200, y, size: 9, font });
      page.drawText(r.score == null ? '—' : `${r.score}/${r.max}`, { x: M + 300, y, size: 9, font });
      page.drawText(r.pct == null ? '—' : String(r.pct), { x: M + 370, y, size: 9, font });
      page.drawText(r.submitted_at ? fmtEkb(r.submitted_at) : '—', { x: M + 420, y, size: 9, font });
      y -= 14;
    }
    if (p.frequent_errors.length) {
      y -= 6; text('Частые ошибки:', 11);
      for (const e of p.frequent_errors) for (const [i, l] of wrap(`${e.count} × ${e.text}`).entries()) text((i ? '   ' : '• ') + l, 9);
    }
  }
  if (!s.positions.length) text('Нет позиций для отчёта', 12);
  return pdf.save();
}
