// PDF-отчёт по футбольному тесту (замечания 28.11, стр. 10).
// Стр. 1 — сводка: матч, позиция, тест и версия, период, дата формирования; назначено / приступили / завершили / прошли / средний / порог;
// диаграмма статусов; рейтинг ошибок (n и доля). Далее — разбор каждого вопроса, таблица участников, страницы участников.
// Длинный текст переносится по ширине, заголовки таблиц повторяются на страницах продолжения.
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { fmtEkb } from './util.js';
import { loadFont, STATUS } from './reports.js';

const A4 = [595.28, 841.89], M = 40, W = A4[0] - 2 * M;
const C = { ink: rgb(0.1, 0.1, 0.12), muted: rgb(0.42, 0.44, 0.5), head: rgb(0.04, 0.12, 0.23), line: rgb(0.85, 0.87, 0.9), warn: rgb(0.75, 0.3, 0),
  status: { not_started: rgb(0.8, 0.8, 0.82), in_progress: rgb(0.35, 0.6, 0.95), pending_review: rgb(0.98, 0.7, 0.2), graded: rgb(0.2, 0.7, 0.4) },
  ok: rgb(0.2, 0.65, 0.4), part: rgb(0.98, 0.7, 0.2), bad: rgb(0.86, 0.25, 0.25), skip: rgb(0.7, 0.7, 0.74), bar: rgb(0.86, 0.3, 0.3) };

export async function renderReport(env, s) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const font = await pdf.embedFont(await loadFont(env), { subset: true });
  let page, y, pageNo = 0, repeatHeader = null;
  const clean = (t) => String(t ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').replace(/\t/g, ' ');
  const tw = (t, size) => { try { return font.widthOfTextAtSize(t, size); } catch { return t.length * size * 0.55; } };
  const wrap = (t, size, width) => {
    const out = [];
    for (const para of clean(t).split('\n')) {
      let line = '';
      for (const w of para.split(/\s+/)) {
        const cand = line ? `${line} ${w}` : w;
        if (tw(cand, size) <= width) { line = cand; continue; }
        if (line) out.push(line);
        if (tw(w, size) <= width) { line = w; continue; }
        let chunk = ''; for (const ch of w) { if (tw(chunk + ch, size) > width) { out.push(chunk); chunk = ch; } else chunk += ch; } line = chunk; // очень длинное слово
      }
      out.push(line);
    }
    return out;
  };
  const footer = () => page.drawText(`${clean(s.test.title)} · версия ${s.test.version} · стр. ${pageNo}`, { x: M, y: 22, size: 8, font, color: C.muted });
  const newPage = () => { page = pdf.addPage(A4); pageNo++; y = A4[1] - M; footer(); if (repeatHeader) repeatHeader(); };
  const need = (h) => { if (y - h < M) newPage(); };
  const text = (t, size = 10, color = C.ink, x = M, width = W - (x - M)) => { for (const l of wrap(t, size, width)) { need(size + 4); page.drawText(l, { x, y: y - size, size, font, color }); y -= size + 4; } };
  const gap = (h = 6) => { y -= h; };
  const h1 = (t) => { need(30); text(t, 16, C.head); gap(4); };
  const h2 = (t) => { need(26); gap(6); text(t, 12.5, C.head); gap(2); };

  // таблица с переносом текста в ячейках и повтором заголовка
  const table = (cols, rows, size = 8.5) => {
    const drawHead = () => { need(size + 10); let x = M; for (const c of cols) { page.drawText(c.t, { x: x + 2, y: y - size, size, font, color: C.muted }); x += c.w; } y -= size + 6; page.drawLine({ start: { x: M, y: y + 2 }, end: { x: M + W, y: y + 2 }, thickness: 0.5, color: C.line }); };
    repeatHeader = drawHead; drawHead();
    for (const r of rows) {
      const cells = cols.map((c, i) => wrap(r[i] ?? '', size, c.w - 4));
      const h = Math.max(...cells.map((l) => l.length)) * (size + 3) + 4;
      if (y - h < M) newPage();
      let x = M;
      cells.forEach((lines, i) => { lines.forEach((l, j) => page.drawText(l, { x: x + 2, y: y - size - j * (size + 3), size, font, color: C.ink })); x += cols[i].w; });
      y -= h; page.drawLine({ start: { x: M, y: y + 1 }, end: { x: M + W, y: y + 1 }, thickness: 0.3, color: C.line });
    }
    repeatHeader = null; gap(6);
  };
  const hbar = (label, n, total, color, labelW = 150) => {
    need(16); const bw = W - labelW - 70;
    page.drawText(clean(label).slice(0, 40), { x: M, y: y - 9, size: 9, font, color: C.ink });
    page.drawRectangle({ x: M + labelW, y: y - 11, width: bw, height: 10, color: rgb(0.94, 0.95, 0.96) });
    if (total && n) page.drawRectangle({ x: M + labelW, y: y - 11, width: Math.max(1, (bw * n) / total), height: 10, color });
    page.drawText(`${n} (${total ? Math.round((n / total) * 1000) / 10 : 0}%)`, { x: M + labelW + bw + 6, y: y - 9, size: 9, font, color: C.ink });
    y -= 16;
  };

  // ===== Стр. 1: сводка =====
  newPage();
  const t = s.totals, m = s.match || {};
  h1('Отчёт по тесту');
  if (t.preliminary) text('ПРЕДВАРИТЕЛЬНЫЙ: есть ответы, ожидающие ручной проверки', 10, C.warn);
  text(`Матч: ${m.title || '—'}${m.is_sample ? ' (Пример)' : ''}${m.starts_at ? ` · ${fmtEkb(m.starts_at)} (Екб)` : ''}${m.venue ? ` · ${m.venue}` : ''}`);
  text(`Позиция: ${s.positions.map((p) => p.position.title).join(', ') || '—'}`);
  text(`Тест: ${s.test.title} · версия ${s.test.version} · вопросов в попытке: ${s.test.count} · уровень: ${({ easy: 'лёгкий', medium: 'средний', hard: 'сложный' })[s.test.level] || 'все'}`);
  text(`Период: ${s.test.opens_at ? fmtEkb(s.test.opens_at) : 'с открытия'} — ${s.test.closes_at ? fmtEkb(s.test.closes_at) : 'до закрытия'} (Екб)`);
  text(`Сформирован: ${fmtEkb(s.generated_at)} (Екатеринбург)`, 9, C.muted);
  text(s.note, 8.5, C.muted);
  gap(6);
  table([{ t: 'Назначено', w: 75 }, { t: 'Приступили', w: 75 }, { t: 'Завершили', w: 75 }, { t: 'Прошли', w: 70 }, { t: 'Средний %', w: 80 }, { t: 'Порог', w: 60 }, { t: 'Ждут проверки', w: W - 435 }],
    [[t.assigned, t.started, t.finished, t.passed, t.avg_pct ?? '—', `${s.test.pass_pct}%`, t.counts.pending_review].map(String)], 10);
  h2('Статусы участников');
  for (const k of Object.keys(STATUS)) hbar(STATUS[k], t.counts[k], t.assigned, C.status[k]);
  if (s.positions.length > 1) { h2('По позициям'); table([{ t: 'Позиция', w: 170 }, { t: 'Назн.', w: 50 }, { t: 'Приступ.', w: 60 }, { t: 'Заверш.', w: 60 }, { t: 'Прошли', w: 60 }, { t: 'Средний %', w: W - 400 }], s.positions.map((p) => [p.position.title, p.assigned, p.started, p.finished, p.passed, p.avg_pct ?? '—'].map(String))); }
  h2('Рейтинг ошибок (неверно + частично + без ответа, от получивших вопрос)');
  if (!s.top_errors.length) text('Ошибок нет или ещё нет завершённых попыток.', 9, C.muted);
  for (const [i, e] of s.top_errors.entries()) { text(`${i + 1}. ${e.text}`, 8.5); hbar(`n = ${e.n} из ${e.issued}`, e.n, e.issued, C.bar, 90); }

  // ===== Разбор вопросов =====
  newPage();
  h1('Разбор вопросов');
  text('Для каждого вопроса: сколько раз выдан, верно / частично / неверно / без ответа. База — только участники, получившие вопрос. Индекс решаемости p = верно / получили вопрос; для невыданных вопросов не считается.', 8.5, C.muted);
  for (const [i, q] of s.questions.entries()) {
    need(80); gap(4);
    text(`${i + 1}. ${q.text}`, 10);
    text(`Правильный ответ: ${q.correct_answer}`, 9, C.ok, M + 10);
    text(`Выдан: ${q.issued} · верно ${q.correct} · частично ${q.partial} · неверно ${q.wrong} · без ответа ${q.skipped}${q.pending ? ` · ждут проверки ${q.pending}` : ''} · p = ${q.p ?? '—'}`, 9, C.ink, M + 10);
    // полоса исходов
    need(14); let x = M + 10; const bw = W - 10;
    for (const [n, col] of [[q.correct, C.ok], [q.partial, C.part], [q.wrong, C.bad], [q.skipped, C.skip]]) { const w = q.issued ? (bw * n) / q.issued : 0; if (w > 0) page.drawRectangle({ x, y: y - 9, width: w, height: 8, color: col }); x += w; }
    y -= 14;
    if (q.dist) q.options.forEach((o, j) => text(`${q.dist[j]} — ${o}`, 8.5, C.muted, M + 20));
    else if (q.answers.length) { text('Частые ответы:', 8.5, C.muted, M + 10); for (const a of q.answers) text(`${a.n} × ${a.text}`, 8.5, C.muted, M + 20); }
  }
  if (!s.questions.length) text('Ещё нет завершённых попыток.', 9, C.muted);

  // ===== Таблица участников =====
  newPage();
  h1('Участники');
  table([{ t: 'ФИО', w: 140 }, { t: 'Позиция', w: 90 }, { t: 'Статус', w: 75 }, { t: 'Баллы', w: 50 }, { t: '%', w: 35 }, { t: 'Итог', w: 50 }, { t: 'Поп.', w: 30 }, { t: 'Сдано (Екб)', w: W - 470 }],
    s.participants.map((r) => [r.full_name, r.position_title, STATUS[r.status], r.score == null ? '—' : `${r.score}/${r.max}`, r.pct ?? '—', r.passed == null ? '—' : r.passed ? 'прошёл' : 'не прошёл', r.attempts, r.submitted_at ? fmtEkb(r.submitted_at) : '—'].map(String)));

  // ===== Страница каждого участника =====
  for (const r of s.participants) {
    if (!r.items.length) continue;
    newPage();
    h1(r.full_name);
    text(`${r.position_title} · ${STATUS[r.status]} · ${r.score ?? '—'}/${r.max ?? '—'} (${r.pct ?? '—'}%) · попыток: ${r.attempts}${r.attempts > 1 ? ' (показана последняя)' : ''} · сдано: ${r.submitted_at ? fmtEkb(r.submitted_at) : '—'}`, 9, C.muted);
    table([{ t: '№', w: 22 }, { t: 'Вопрос', w: 190 }, { t: 'Ответ участника', w: 120 }, { t: 'Правильный ответ', w: 125 }, { t: 'Баллы', w: W - 457 }],
      r.items.map((it) => [it.idx + 1, it.text, it.given, it.correct, it.pending ? 'на проверке' : `${it.points}/${it.max}`].map(String)), 8);
  }
  return pdf.save();
}
