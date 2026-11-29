// Типы вопросов и автопроверка. Чистые функции — покрыты тестами (worker/test).
//
// Формат body (JSON в question_versions.body) по типам:
//  single   {text, options:[str], correct:int}
//  multi    {text, options:[str], correct:[int], partial?:bool}
//  text     {text, accepted:[str], case_sensitive?:bool, fuzzy?:bool, ignore_spaces?:bool}  слово / пропуск
//           норма сравнения: регистр, ё/е, лишние пробелы, кавычки, тире и точки не учитываются;
//           fuzzy — допускается одна опечатка в ответах от 5 букв; ignore_spaces — пробелы не учитываются вовсе
//  blanks   {text:"... ___ ... ___", blanks:[[str],[str]]}          несколько пропусков
//  fragment {text, passage, accepted:[str]}                         найти фрагмент в тексте
//  number   {text, unit?, value?, tolerance?, min?, max?}
//  slider   {text, min, max, step, value?, range?:[a,b]}
//  order    {text, items:[str]}  (items в правильном порядке)       последовательность
//  point    {text, image_media_id, zone:{x,y,w,h}}  (доли 0..1)     точка на фото/схеме
//  essay    {text, criteria, reference}                             развёрнутый ответ / кейс (вручную)
//  case_map {text, image_media_id, zone, point_points, criteria, reference}  кейс с картой: точка авто + пояснение вручную
// Любой тип может иметь image_media_id (фото/схема к вопросу) и explanation (разбор).

export const QUESTION_TYPES = {
  single: 'Один вариант',
  multi: 'Несколько вариантов',
  text: 'Слово / пропуск',
  blanks: 'Несколько пропусков',
  fragment: 'Найти фрагмент в тексте',
  number: 'Число',
  slider: 'Ползунок',
  order: 'Последовательность',
  match: 'Сопоставление пар',
  point: 'Точка на фото / схеме',
  essay: 'Развёрнутый ответ / кейс',
  case_map: 'Практический кейс с картой',
};

export const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[\s\u00a0]+/g, ' ')
    .replace(/[‐‑‒–—―-]+/g, ' ')
    .replace(/[.,;:!?«»„“”"'()]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Расстояние Левенштейна (для допуска одной опечатки). */
export function lev(a, b) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 3;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
/** Совпадает ли текстовый ответ с одним из допустимых по правилам вопроса. */
export function textMatches(body, answer) {
  const acc = body.accepted || [];
  if (body.case_sensitive) return acc.some((x) => String(x).trim() === String(answer).trim());
  const k = (v) => (body.ignore_spaces ? norm(v).replace(/ /g, '') : norm(v));
  const a = k(answer);
  return acc.some((x) => { const e = k(x); return e === a || (body.fuzzy && e.length >= 5 && lev(e, a) <= 1); });
}

/** Типы, которые проверяются без человека. Только их можно публиковать в футбольных тестах. */
export const AUTO_TYPES = new Set(['single', 'multi', 'text', 'blanks', 'fragment', 'number', 'slider', 'order', 'point', 'match']);

/** Правило времени: N выданных вопросов = N минут на всю попытку; для футбола — не позже закрытия теста. */
export function attemptDeadline(n, closesAt = null, now = Date.now(), durationMin = null) {
  // durationMin — ручная длительность теста из конструктора (ТЗ 29.11): заменяет правило «N вопросов = N минут»
  let t = now + (Number(durationMin) > 0 ? Number(durationMin) : Math.max(1, n)) * 60_000;
  if (closesAt) t = Math.min(t, Date.parse(closesAt));
  return new Date(t).toISOString();
}

/** Проверка ключа на примерах ответов (для редактора): [{answer, ok, points}] */
export function checkKey(type, body, examples, max = 1) {
  return (examples || []).map((answer) => { const g = grade(type, body, answer, max); return { answer, points: g.auto, ok: g.auto >= max && max > 0, review: g.review, skipped: !!g.skipped }; });
}

const toNum = (v) => {
  if (v === null || v === undefined || v === '') return NaN;
  return Number(String(v).replace(',', '.').replace(/\s/g, ''));
};

const inZone = (pt, z) =>
  pt && z && typeof pt.x === 'number' && typeof pt.y === 'number' &&
  pt.x >= z.x && pt.x <= z.x + z.w && pt.y >= z.y && pt.y <= z.y + z.h;

export function isEmptyAnswer(type, a) {
  if (a === null || a === undefined) return true;
  if (type === 'multi' || type === 'order') return !Array.isArray(a) || a.length === 0;
  if (type === 'match') return !Array.isArray(a) || a.every((x) => x === null || x === undefined || x === '');
  if (type === 'blanks') return !Array.isArray(a) || a.every((x) => !String(x ?? '').trim());
  if (type === 'point') return typeof a !== 'object' || typeof a.x !== 'number';
  if (type === 'case_map') return !a || (typeof a.point?.x !== 'number' && !String(a.text ?? '').trim());
  return String(a).trim() === '';
}

/** Проверка вопросу без человека. Возвращает {auto, review} — review=true, если нужна ручная оценка. */
export function grade(type, body, answer, max) {
  max = Number(max) || 0;
  if (isEmptyAnswer(type, answer)) return { auto: 0, review: false, skipped: true };
  switch (type) {
    case 'single':
      return { auto: Number(answer) === Number(body.correct) ? max : 0, review: false };
    case 'multi': {
      const correct = new Set((body.correct || []).map(Number));
      const given = new Set(answer.map(Number));
      const exact = correct.size === given.size && [...correct].every((x) => given.has(x));
      if (exact) return { auto: max, review: false };
      if (!body.partial) return { auto: 0, review: false };
      let right = 0, wrong = 0;
      for (const g of given) correct.has(g) ? right++ : wrong++;
      const share = Math.max(0, (right - wrong) / (correct.size || 1));
      return { auto: round(max * share), review: false };
    }
    case 'text':
    case 'fragment': {
      return { auto: textMatches(body, answer) ? max : 0, review: false };
    }
    case 'blanks': {
      const blanks = body.blanks || [];
      if (!blanks.length) return { auto: 0, review: false };
      let ok = 0;
      blanks.forEach((acc, i) => { if (textMatches({ ...body, accepted: acc || [], case_sensitive: false }, answer[i])) ok++; });
      return { auto: round((max * ok) / blanks.length), review: false };
    }
    case 'number': {
      const v = toNum(answer);
      if (Number.isNaN(v)) return { auto: 0, review: false };
      let ok;
      if (body.min !== undefined && body.max !== undefined && body.value === undefined) ok = v >= Number(body.min) && v <= Number(body.max);
      else ok = Math.abs(v - Number(body.value)) <= Number(body.tolerance || 0) + 1e-9;
      return { auto: ok ? max : 0, review: false };
    }
    case 'slider': {
      const v = toNum(answer);
      const ok = Array.isArray(body.range) ? v >= body.range[0] && v <= body.range[1] : v === Number(body.value);
      return { auto: ok ? max : 0, review: false };
    }
    case 'order': {
      const n = (body.items || []).length;
      const ok = answer.length === n && answer.every((x, i) => Number(x) === i);
      return { auto: ok ? max : 0, review: false };
    }
    case 'point':
      return { auto: inZone(answer, body.zone) ? max : 0, review: false };
    case 'match': {
      // Сопоставление (ТЗ 29.11, A35): answer[i] — номер правой части, выбранной для i-й левой; верно, если answer[i] === i.
      // body.partial — доля баллов за каждую верную пару, иначе всё или ничего.
      const n = (body.pairs || []).length;
      if (!n) return { auto: 0, review: false };
      const ok = Array.from({ length: n }, (_, i) => Number(answer[i]) === i && answer[i] !== null && answer[i] !== '').filter(Boolean).length;
      return { auto: body.partial ? round((max * ok) / n) : ok === n ? max : 0, review: false };
    }
    case 'essay':
      return { auto: 0, review: true };
    case 'case_map': {
      const pp = Math.min(max, Number(body.point_points ?? max / 2));
      const auto = inZone(answer.point, body.zone) ? pp : 0;
      const hasText = String(answer.text ?? '').trim() !== '';
      return { auto, review: hasText && max - pp > 0 };
    }
    default:
      return { auto: 0, review: true };
  }
}

/** Что показываем ученику до сдачи: без ключей, критериев и эталонов. */
export function publicBody(type, body, seed = 1) {
  const b = { ...body };
  for (const k of ['correct', 'accepted', 'tolerance', 'zone', 'criteria', 'reference', 'explanation', 'point_points', 'range', 'case_sensitive', 'partial', 'fuzzy', 'ignore_spaces', 'verified', 'reference_source']) delete b[k];
  if (type === 'number') { delete b.value; delete b.min; delete b.max; }
  if (type === 'slider') delete b.value;
  if (type === 'blanks') { b.blank_count = (body.blanks || []).length; delete b.blanks; }
  if (type === 'order') {
    const idx = (body.items || []).map((_, i) => i);
    shuffle(idx, mulberry(seed));
    if (idx.length > 1 && idx.every((x, i) => x === i)) idx.reverse();
    b.items = idx.map((i) => ({ id: i, text: body.items[i] }));
  }
  if (type === 'case_map') b.point_points = body.point_points;
  if (type === 'match') {
    const pairs = body.pairs || [];
    const idx = pairs.map((_, i) => i);
    shuffle(idx, mulberry(seed + 7));
    if (idx.length > 1 && idx.every((x, i) => x === i)) idx.reverse();
    b.left = pairs.map((p) => ({ text: p.left, media_id: p.left_media_id || null }));
    b.right = idx.map((i) => ({ id: i, text: pairs[i].right, media_id: pairs[i].right_media_id || null }));
    b.partial = !!body.partial;
    delete b.pairs;
  }
  return b;
}

export function summarize(items) {
  let score = 0, max = 0, pending = false;
  for (const it of items) {
    max += Number(it.max_points) || 0;
    if (it.needs_review && (it.manual_points === null || it.manual_points === undefined)) pending = true;
    score += Number(it.manual_points ?? it.auto_points ?? 0);
  }
  return { score: round(score), max: round(max), pct: max ? round((score / max) * 100) : 0, pending };
}

/** Для кейса с картой ручная оценка добавляется к автобаллу за точку. */
export function combineManual(type, body, auto, manualPart, max) {
  if (type === 'case_map') return round(Math.min(max, Number(auto || 0) + Number(manualPart || 0)));
  return round(Math.min(max, Number(manualPart || 0)));
}

/** Проверяет, что вопрос заполнен (без ключа или критериев остаётся черновиком). */
export function validateQuestion(type, body) {
  const e = [];
  if (!QUESTION_TYPES[type]) e.push('Неизвестный тип вопроса');
  if (!String(body?.text ?? '').trim()) e.push('Нет формулировки');
  const opts = body?.options || [];
  if (type === 'single' && (opts.length < 2 || !(body.correct >= 0 && body.correct < opts.length))) e.push('Нужно ≥2 варианта и правильный ответ');
  if (type === 'multi' && (opts.length < 2 || !(body.correct || []).length)) e.push('Нужно ≥2 варианта и хотя бы один правильный');
  if ((type === 'text' || type === 'fragment') && !(body.accepted || []).length) e.push('Нужны допустимые ответы');
  if (type === 'fragment' && !body.passage) e.push('Нужен текст для поиска фрагмента');
  if (type === 'blanks' && !(body.blanks || []).length) e.push('Нужны ответы для пропусков');
  if (type === 'number' && body.value === undefined && (body.min === undefined || body.max === undefined)) e.push('Нужно значение или интервал');
  if (type === 'slider' && (body.min === undefined || body.max === undefined || (body.value === undefined && !body.range))) e.push('Нужны min/max и значение или диапазон');
  if (type === 'order' && (body.items || []).length < 2) e.push('Нужно ≥2 элемента');
  if (type === 'match') {
    const pr = body.pairs || [];
    if (pr.length < 2) e.push('Нужно ≥2 пары');
    if (pr.some((p) => !String(p.left ?? '').trim() && !p.left_media_id || !String(p.right ?? '').trim() && !p.right_media_id)) e.push('У каждой пары должны быть обе части');
    if (new Set(pr.map((p) => String(p.right ?? '').trim().toLowerCase())).size < pr.length) e.push('Правые части пар не должны повторяться');
  }
  if ((type === 'single' || type === 'multi') && opts.some((o) => (typeof o === 'object' ? !o?.media_id && !String(o?.text ?? '').trim() : !String(o ?? '').trim()))) e.push('Пустой вариант ответа');
  if ((type === 'point' || type === 'case_map') && (!body.zone || !body.image_media_id)) e.push('Нужны изображение и зона');
  if ((type === 'essay' || type === 'case_map') && !body.criteria) e.push('Нужны критерии оценки');
  return e;
}

// ===== выборка =====
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(arr, rnd = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Футбол: ровно n разных вопросов, сначала невиденные. Если в банке меньше n — ошибка с нехваткой. */
export function pickFootball(poolIds, seenIds, n = 20, rnd = Math.random) {
  const uniq = [...new Set(poolIds)];
  if (uniq.length < n) return { ok: false, missing: n - uniq.length };
  const seen = new Set(seenIds);
  const fresh = shuffle(uniq.filter((id) => !seen.has(id)), rnd);
  const old = shuffle(uniq.filter((id) => seen.has(id)), rnd);
  return { ok: true, ids: [...fresh, ...old].slice(0, n) };
}

/** Метро: случайная выборка из банка (без дублей). count=0 — все. */
export function pickRandom(ids, count, rnd = Math.random) {
  const u = shuffle([...new Set(ids)], rnd);
  return count > 0 ? u.slice(0, count) : u;
}

/** Окно футбольного теста. Все времена — ISO UTC. */
export function testWindow(cfg, now = new Date()) {
  const t = now.getTime();
  const opens = cfg.opens_at ? Date.parse(cfg.opens_at) : null;
  const closes = cfg.closes_at ? Date.parse(cfg.closes_at) : null;
  if (cfg.manual) {
    if (!cfg.manual_open) return { open: false, reason: 'Тест ещё не открыт администратором' };
    if (closes && t >= closes) return { open: false, reason: 'Время теста истекло' };
    return { open: true, closes_at: cfg.closes_at || null };
  }
  if (opens && t < opens) return { open: false, reason: 'Тест откроется позже', opens_at: cfg.opens_at };
  if (closes && t >= closes) return { open: false, reason: 'Время теста истекло' };
  return { open: true, closes_at: cfg.closes_at || null };
}

function round(x) { return Math.round(x * 100) / 100; }
