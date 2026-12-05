// Общий расчёт смен (сайт и воркер). Время — местное Екатеринбурга, точность — минута.
// Интервал смены делится на части на границах суток (и месяца), окна ночной работы, вечернего окна и праздничной даты.
// Неоплачиваемые перерывы вычитаются там, где они фактически пришлись. Признаки (ночь, праздник, вечер) могут пересекаться:
// праздничный ночной час остаётся одним рабочим часом, а в начислениях объясняется отдельными строками.

export const toMin = (s) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '').trim()); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
export const fmtHM = (min) => { const s = min < 0 ? '−' : ''; min = Math.abs(Math.round(min)); return `${s}${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`; };
export const fmtH = (min) => { const h = Math.floor(Math.abs(min) / 60), m = Math.round(Math.abs(min) % 60); return `${min < 0 ? '−' : ''}${h} ч${m ? ` ${m} мин` : ''}`; };
/** «0 ч 00 мин» — всегда с минутами (вечерние часы: ноль показывается явно, а не сообщением об ошибке) */
export const fmtHM0 = (min) => { const a = Math.round(Math.abs(min || 0)); return `${min < 0 ? '−' : ''}${Math.floor(a / 60)} ч ${String(a % 60).padStart(2, '0')} мин`; };
export const clock = (abs) => { const d = ((abs % 1440) + 1440) % 1440; return `${String(Math.floor(d / 60)).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`; };

// даты как дни от эпохи (UTC-полдень, без часовых поясов)
export const dayNum = (iso) => Math.floor(Date.parse(iso + 'T12:00:00Z') / 864e5);
export const isoOf = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
export const dow = (iso) => new Date(iso + 'T12:00:00Z').getUTCDay(); // 0 — воскресенье
export const monthOf = (iso) => iso.slice(0, 7);
export const daysInMonth = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };

/** Абсолютные интервалы смены в минутах от полуночи дня 0 (дата начала смены). Конец ≤ начала — следующий день. */
export function shiftIntervals(tpl) {
  const segs = [], brks = [], issues = [];
  let base = 0, prevEnd = null;
  for (const s of tpl.segments || []) {
    let a = toMin(s.start), b = toMin(s.end);
    if (a == null || b == null) { issues.push(`Не задано время отрезка ${s.start || '?'}–${s.end || '?'}`); continue; }
    a += base; if (prevEnd != null && a < prevEnd - 360) { a += 1440; base += 1440; } // сильно раньше конца прошлого отрезка — следующий день; иначе это пересечение
    b += base; if (b <= a) b += 1440;
    segs.push({ start: a, end: b, label: s.label || null }); prevEnd = b;
    if (b >= base + 1440) base = Math.floor(b / 1440) * 1440;
  }
  const first = segs[0]?.start ?? 0;
  for (const br of tpl.breaks || []) {
    let a = toMin(br.start), b = toMin(br.end);
    if (a == null || b == null) continue;
    while (a < first) a += 1440;
    // перерыв ставим в тот отрезок, в который он попадает
    const seg = segs.find((s) => a >= s.start && a < s.end) || segs.find((s) => a + 1440 >= s.start && a + 1440 < s.end);
    if (seg && !(a >= seg.start && a < seg.end)) a += 1440;
    b = a + (((b - a) % 1440) + 1440) % 1440;
    if (!seg) issues.push(`Перерыв ${br.start}–${br.end} вне рабочих отрезков`);
    brks.push({ start: a, end: b, paid: !!br.paid, type: br.type || 'break', status: br.status || null });
  }
  // пересечения отрезков: считаем один раз
  const sorted = [...segs].sort((x, y) => x.start - y.start), merged = [];
  for (const s of sorted) {
    const last = merged[merged.length - 1];
    if (last && s.start < last.end) { issues.push(`Отрезки ${clock(last.start)}–${clock(last.end)} и ${clock(s.start)}–${clock(s.end)} пересекаются — общий период учтён один раз`); last.end = Math.max(last.end, s.end); }
    else merged.push({ ...s });
  }
  return { segs: merged, breaks: brks, issues };
}

/** Вычитает интервалы sub из list */
function subtract(list, sub) {
  let out = list.map((x) => ({ ...x }));
  for (const b of sub) {
    const next = [];
    for (const x of out) {
      if (b.end <= x.start || b.start >= x.end) { next.push(x); continue; }
      if (b.start > x.start) next.push({ ...x, end: b.start });
      if (b.end < x.end) next.push({ ...x, start: b.end });
    }
    out = next;
  }
  return out;
}
const overlap = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));
/** Минуты внутри повторяющегося окна [ws, we) (we < ws — через полночь) на интервале [a, b) */
export function windowMin(a, b, ws, we) {
  let t = 0;
  for (let d = Math.floor(a / 1440) - 1; d <= Math.floor(b / 1440) + 1; d++) {
    const s = d * 1440 + ws, e = d * 1440 + (we > ws ? we : we + 1440);
    t += overlap(a, b, s, e);
  }
  return t;
}

/**
 * Полный расчёт одной смены на дату.
 * opts: { night: {start:'22:00', end:'06:00'}, evening: {start, end} | null, holidays: Set('YYYY-MM-DD'), ownDayoff?: bool }
 * Возвращает: work (мин работы за вычетом неоплачиваемых перерывов), paid (работа + оплачиваемые перерывы + поправки),
 * night, evening, holiday, gaps (разрывы между отрезками), pieces (части по суткам), months {YYYY-MM: {...}}, issues.
 */
export function calcShift(date, tpl, opts = {}) {
  const night = opts.night || { start: '22:00', end: '06:00' };
  const ns = toMin(night.start), ne = toMin(night.end);
  const ev = opts.evening && toMin(opts.evening.start) != null ? [toMin(opts.evening.start), toMin(opts.evening.end)] : null;
  const hol = opts.holidays || new Set();
  const { segs, breaks, issues } = shiftIntervals(tpl);
  const unpaid = breaks.filter((b) => !b.paid), paidBr = breaks.filter((b) => b.paid);
  const workIv = subtract(segs, unpaid);
  const d0 = dayNum(date);
  const pieces = [];
  // fullSpan: «во всех расчётах считается всё с подменами и отдыхами» — ночные, вечерние, разрывные и праздничные часы
  // считаются по всему интервалу смены, включая перерывы; рабочие минуты (work) по-прежнему без неоплачиваемых перерывов
  const catIv = opts.fullSpan ? segs : workIv;
  const workMin = workIv.reduce((s, iv) => s + (iv.end - iv.start), 0);
  for (const iv of catIv) {
    for (let d = Math.floor(iv.start / 1440); d * 1440 < iv.end; d++) {
      const a = Math.max(iv.start, d * 1440), b = Math.min(iv.end, (d + 1) * 1440);
      if (b <= a) continue;
      const iso = isoOf(d0 + d);
      pieces.push({ date: iso, start: a, end: b, min: b - a, night: windowMin(a, b, ns, ne), evening: ev ? windowMin(a, b, ev[0], ev[1]) : 0, holiday: hol.has(iso) ? b - a : 0 });
    }
  }
  const sum = (k, list = pieces) => list.reduce((s, p) => s + p[k], 0);
  const work = opts.fullSpan ? workMin : sum('min');
  const extra = (tpl.extra || []).reduce((s, x) => s + (Number(x.min) || 0), 0);
  const paidBreaks = paidBr.reduce((s, b) => s + (b.end - b.start), 0);
  const paid = work + extra;
  const months = {};
  for (const p of pieces) { const m = monthOf(p.date); const o = (months[m] ||= { work: 0, night: 0, evening: 0, holiday: 0 }); o.work += p.min; o.night += p.night; o.evening += p.evening; o.holiday += p.holiday; }
  const gaps = []; for (let i = 1; i < segs.length; i++) if (segs[i].start > segs[i - 1].end) gaps.push({ start: segs[i - 1].end, end: segs[i].start, min: segs[i].start - segs[i - 1].end });
  const span = segs.length ? segs[segs.length - 1].end - segs[0].start : 0;
  const norm = tpl.norm_paid_min != null && tpl.norm_paid_min !== '' ? Number(tpl.norm_paid_min) : null;
  const diff = norm != null ? norm - paid : 0;
  if (norm != null && diff !== 0) issues.push(`Нормативная оплачиваемая длительность ${fmtH(norm)}, а по интервалам ${fmtH(paid)} — расхождение ${fmtH(diff)}. Внесите оплачиваемый интервал (приёмка, сдача) или документированную поправку.`);
  const beforeMid = pieces.filter((p) => p.date === date).reduce((s, p) => s + p.min, 0);
  return { date, segs, breaks, pieces, work, paid, extra, paidBreaks, night: sum('night'), evening: sum('evening'), holiday: sum('holiday'), gaps, gapMin: gaps.reduce((s, g) => s + g.min, 0), span, norm, normDiff: diff, beforeMid, afterMid: work - beforeMid, months, issues, cross: segs.some((s) => s.end > 1440) };
}

/** Подходит ли шаблон к дате (дни применения, период действия, праздник).
 *  Праздничная дата раскладывается как «выходной» (по умолчанию) или как «будний» день: holidays.mode(date) → 'weekend' | 'weekday'
 *  (настройка layouts.holidays; у обычного Set режима нет — тогда выходной). Шаблоны с пометкой «holiday» подходят к любому празднику. */
export function tplMatches(t, date, holidays = new Set()) {
  if (t.valid_from && date < t.valid_from) return false;
  if (t.valid_to && date > t.valid_to) return false;
  const days = Array.isArray(t.days) ? t.days : ['any'];
  if (!days.length || days.includes('any')) return true;
  const w = dow(date), isHol = holidays.has(date);
  const hm = isHol ? (typeof holidays.mode === 'function' && holidays.mode(date) === 'weekday' ? 'weekday' : 'weekend') : null;
  const names = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const isWe = w === 0 || w === 6;
  const weekdayKind = isHol ? hm === 'weekday' : !isWe, weekendKind = isHol ? hm === 'weekend' : isWe;
  // дни недели по названию на праздничной дате подходят только если день недели совпадает с выбранным видом раскладки
  const nameOk = !isHol || (hm === 'weekend' ? isWe : !isWe);
  return days.some((d) => (d === 'holiday' && isHol) || (d === 'weekday' && weekdayKind) || (d === 'weekend' && weekendKind) || (nameOk && d === names[w]));
}
const GENERIC_DAYS = ['any', 'weekday', 'weekend', 'holiday'];
const isDaySpecific = (t) => Array.isArray(t.days) && t.days.length > 0 && !t.days.some((d) => GENERIC_DAYS.includes(d));
/** Варианты кода на дату: если подходит несколько — вернуть все (машинисту показываются различия).
 *  Но раскладка конкретного дня (пт, сб…) главнее общей «будни/выходные», а более новый набор раскладок (по дате «действует с») главнее прежнего. */
export function variantsFor(templates, code, date, holidays) {
  let r = templates.filter((t) => t.code === code && t.status !== 'draft' && tplMatches(t, date, holidays));
  if (r.some(isDaySpecific) && r.some((t) => !isDaySpecific(t))) r = r.filter(isDaySpecific);
  const sets = new Set(r.map((t) => t.layout_set || ''));
  if (sets.size > 1) {
    const top = r.reduce((m, t) => ((t.valid_from || '') > m ? (t.valid_from || '') : m), '');
    const keep = new Set(r.filter((t) => (t.valid_from || '') === top).map((t) => t.layout_set || ''));
    r = r.filter((t) => keep.has(t.layout_set || ''));
  }
  return r;
}
export const DAY_LABEL = { any: 'любой день', weekday: 'будни', weekend: 'выходные', holiday: 'праздники', mon: 'пн', tue: 'вт', wed: 'ср', thu: 'чт', fri: 'пт', sat: 'сб', sun: 'вс' };

/** Месячный итог по записям календаря. entries: [{date, kind, data:{segments,breaks,extra,norm_paid_min,code,category}}] */
export function monthTotals(ym, entries, opts = {}) {
  const t = { tabelParts: [], absences: {}, shifts: 0, work: 0, paid: 0, night: 0, evening: 0, holiday: 0, dayoffWork: 0, split: 0, gapMin: 0, splitBase: 0, dayoffs: 0, filled: 0, days: daysInMonth(ym), rows: [], issues: [], tabelMilli: 0, tabelLegacy: 0, tabelMissing: 0, layoutMin: 0, payDays: {} };
  const own = new Set(entries.filter((e) => e.kind === 'dayoff').map((e) => e.date));
  const pairs = opts.splitAuto ? splitPairs(entries) : null;
  t.pairs = 0; t.nightNoNight = 0;
  for (const e of entries) {
    if (e.kind === 'dayoff') { if (monthOf(e.date) === ym) { t.dayoffs++; t.filled++; const a = e.data?.absence; if (a) (t.absences[a] ||= { n: 0, title: e.data.title || a }).n++; } continue; }
    const r = calcShift(e.date, e.data || {}, opts);
    const m = r.months[ym];
    const tb = tabelOfEntry(e.data);
    if (monthOf(e.date) === ym) {
      t.shifts++; t.filled++; if (r.gaps.length) { t.split++; t.gapMin += r.gapMin; }
      t.layoutMin += r.paid;
      // «Часы в табель»: ручное значение смены; старые записи без значения — «По прежнему расчёту» (оплачиваемые минуты), новые — предварительно
      if (tb.milli != null) t.tabelMilli += tb.milli; else { t.tabelMilli += Math.round((r.paid / 60) * 1000); if (tb.legacy) t.tabelLegacy++; else t.tabelMissing++; }
    }
    // часы по фактическим датам для расчёта зарплаты (табель — на дату начала смены; интервальные — по датам частей)
    const pr = pairs ? pairs.get(e.date) : null;
    const split = pairs ? !!pr : !!(opts.splitWork ? opts.splitWork(e.data) : false);
    if (pairs && monthOf(e.date) === ym) { if (pr?.role === 'night') t.pairs++; else if (!pr && isNightCode(e.data?.code)) t.nightNoNight++; }
    for (const p of r.pieces) { if (monthOf(p.date) !== ym) continue; const o = (t.payDays[p.date] ||= { date: p.date, tabel: 0, night: 0, evening: 0, split: 0, holiday: 0 }); o.night += p.night / 60; o.evening += p.evening / 60; o.holiday += p.holiday / 60; if (split) o.split += p.min / 60; }
    if (monthOf(e.date) === ym) {
      const th = (tb.milli != null ? tb.milli : Math.round((r.paid / 60) * 1000)) / 1000;
      const o = (t.payDays[e.date] ||= { date: e.date, tabel: 0, night: 0, evening: 0, split: 0, holiday: 0 }); o.tabel += th;
      // табельные часы смены по местным датам частей (переход через полночь, в т. ч. 31.12 → 01.01): нужны для надбавок с датой начала (старший машинист)
      const tot = r.pieces.reduce((s, p) => s + p.min, 0);
      if (tot > 0) for (const p of r.pieces) t.tabelParts.push({ date: p.date, hours: th * p.min / tot }); else t.tabelParts.push({ date: e.date, hours: th });
    }
    if (!m) continue;
    const share = r.work ? m.work / r.work : 0;
    t.work += m.work; t.paid += Math.round(r.paid * share); t.night += m.night; t.evening += m.evening; t.holiday += m.holiday;
    if (own.has(e.date)) t.dayoffWork += m.work;
    if (opts.splitMatch && opts.splitMatch(e.data)) t.splitBase += Math.round(r.paid * share);
    t.rows.push({ date: e.date, code: e.data?.code, r, month: m, tabel: tb, pair: pr || null, kindLabel: pairs ? pairLabel(e.data?.code, pr) : null });
    for (const i of r.issues) t.issues.push(`${e.date} (${e.data?.code || '—'}): ${i}`);
  }
  t.preliminary = t.filled < t.days;
  t.tabel = t.tabelMilli / 1000;
  t.days_list = Object.values(t.payDays).sort((a, b) => (a.date < b.date ? -1 : 1));
  return t;
}

// ---- Разрывные смены (ответ владельца, п. 2): смена 3хх и на следующую дату смена 1хх — человек не ночевал дома.
// Пара идёт целиком как одна смена; часы пары = сумма часов двух смен (может быть больше или меньше 12 ч, ответ владельца); доплата 30 % — за все часы обеих частей.
// Если на следующий день выходной, дневная, снова ночная или любая смена не на «1» — это «ночь без ночи», не разрывная.
export const isNightCode = (c) => String(c ?? '').trim()[0] === '3';
export const isMorningCode = (c) => String(c ?? '').trim()[0] === '1';
/** Карта дата → {role: 'night'|'morning', night, morning} для всех разрывных пар в записях календаря */
export function splitPairs(entries = []) {
  const by = new Map(entries.filter((e) => e.kind === 'shift').map((e) => [e.date, e]));
  const out = new Map();
  for (const e of by.values()) {
    if (!isNightCode(e.data?.code)) continue;
    const nd = isoOf(dayNum(e.date) + 1), m = by.get(nd);
    if (m && isMorningCode(m.data?.code)) { const p = { night: e.date, morning: nd, night_code: e.data.code, morning_code: m.data.code }; out.set(e.date, { ...p, role: 'night' }); out.set(nd, { ...p, role: 'morning' }); }
  }
  return out;
}
export const PAIR_LABEL = 'Разрывная (ночь + утро)', NIGHT_ALONE_LABEL = 'Ночь без ночи';
export const pairLabel = (code, pair) => (pair ? PAIR_LABEL : isNightCode(code) ? NIGHT_ALONE_LABEL : null);

/** Длительность операций разъяснения смены: проверка последовательности, разрывов и пересечений */
export function checkOps(ops, total) {
  const out = [], rows = [];
  let base = 0, prev = null;
  for (const [i, o] of ops.entries()) {
    if (o.group_head) { rows.push({ ...o, i }); continue; }
    let a = toMin(o.start), b = toMin(o.end);
    if (a == null || b == null) { out.push({ i, msg: 'Не задано время' }); rows.push({ ...o, i, min: null }); continue; }
    a += base; if (prev != null && a < prev - 720) { a += 1440; base += 1440; }
    b += base; if (b < a) { b += 1440; base += 1440; }
    if (prev != null && a > prev) out.push({ i, msg: `Разрыв ${a - prev} мин перед строкой` });
    if (prev != null && a < prev) out.push({ i, msg: `Пересечение ${prev - a} мин с предыдущей строкой` });
    rows.push({ ...o, i, a, b, min: b - a, nextDay: a >= 1440 });
    prev = b;
  }
  const timed = rows.filter((r) => r.min != null && !r.group_head);
  const first = timed[0]?.a, last = timed[timed.length - 1]?.b;
  const sum = timed.reduce((s, r) => s + r.min, 0);
  if (total != null && first != null && last - first !== total) out.push({ i: null, msg: `Сумма по строкам ${fmtH(last - first)} отличается от общего времени смены ${fmtH(total)}` });
  return { rows, issues: out, first, last, span: first != null ? last - first : 0, sum };
}

// ---- ТЗ «Личный кабинет» (стр. 4): три типа смен по первой цифре номера ----
export const SHIFT_TYPES = {
  1: { key: 'morning', label: 'Утренняя', color: '#d97706', bg: '#fef3c7' },   // янтарная
  2: { key: 'day', label: 'Дневная', color: '#15803d', bg: '#dcfce7' },        // зелёная
  3: { key: 'night', label: 'Ночная', color: '#1d4ed8', bg: '#dbeafe' },       // синяя
};
/** Тип смены по первой цифре номера (номер не меняется; ведущие нули сохраняются). Иная первая цифра — конфликт для проверки. */
export function typeOf(code) {
  const c = String(code ?? '').trim();
  const t = SHIFT_TYPES[c[0]];
  return t ? { ...t, digit: c[0], conflict: false } : { key: 'unknown', label: 'Тип не определён', color: '#6b7280', bg: '#f3f4f6', digit: c[0] || '', conflict: true };
}
/** «Часы в табель»: запятая или точка; пусто — не задано (null), «0» — ноль. До 3 знаков после запятой, 0…24. */
export function parseTabel(v) {
  const s = String(v ?? '').trim().replace(',', '.');
  if (!s) return { ok: true, value: null };
  if (!/^\d{1,2}(\.\d{1,3})?$/.test(s) || Number(s) > 24) return { ok: false, error: 'Часы в табель — число от 0 до 24, например 3,6' };
  return { ok: true, value: String(Number(s)) };
}
/** Точная сумма десятичных значений (в тысячных долях часа) */
export const tabelMilli = (v) => (v == null || v === '' ? null : Math.round(Number(String(v).replace(',', '.')) * 1000));
export const sumTabel = (list) => list.reduce((s, v) => s + (tabelMilli(v) || 0), 0) / 1000;
/** Табельные часы записи календаря: ручная правка на дату → значение справочника на момент ввода. legacy — запись создана до обновления. */
export function tabelOfEntry(d = {}) {
  const v = d.tabel_manual != null && d.tabel_manual !== '' ? d.tabel_manual : d.tabel_hours;
  return { milli: tabelMilli(v), legacy: !('tabel_hours' in d), manual: d.tabel_manual != null && d.tabel_manual !== '', source: d.tabel_hours ?? null };
}
export const fmtTabel = (h) => (h == null ? '—' : `${String(Math.round(h * 1000) / 1000).replace('.', ',')} ч`);
