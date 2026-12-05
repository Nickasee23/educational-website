// Поиск по инструкциям (ТЗ стр. 8): разбиение лекций на пункты, нормализация, основы слов, исправление опечаток.
// Общий модуль: сервер строит индекс и ищет, сайт формирует якоря (slug) — одинаково.

/** Якорь заголовка: одинаковые заголовки получают суффикс (тот же алгоритм, что в просмотре лекции) */
export function slug(t, used) {
  let b = String(t).toLowerCase().replace(/[*_`]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'h';
  if (used) { const n = used.get(b) || 0; used.set(b, n + 1); if (n) b = `${b}-${n}`; }
  return b;
}
/** Нормализация текста для поиска: регистр, ё→е, без разметки и знаков */
export const normText = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/[^\p{L}\p{N}.\-]+/gu, ' ').replace(/(^|\s)[.\-]+|[.\-]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
export const STOP = new Set(['не', 'и', 'в', 'во', 'на', 'с', 'со', 'к', 'ко', 'по', 'о', 'об', 'от', 'до', 'за', 'из', 'у', 'для', 'при', 'что', 'как', 'где', 'это', 'или', 'а', 'же', 'ли', 'бы', 'мне', 'делать', 'если', 'когда', 'почему']);
// Лёгкая основа слова (русские окончания): «дверей», «двери», «дверь» → «двер»; «закрываются» → «закрыва»
const ENDINGS = ['иями', 'ями', 'ами', 'ией', 'ией', 'ого', 'его', 'ому', 'ему', 'ыми', 'ими', 'ется', 'ются', 'ются', 'ится', 'атся', 'ятся', 'аться', 'яться', 'иться', 'ться', 'тся', 'лись', 'лась', 'лось', 'ются', 'ешь', 'ете', 'ите', 'ают', 'яют', 'ует', 'ают', 'ает', 'яет', 'ило', 'ила', 'или', 'ала', 'али', 'ало', 'ость', 'ости', 'остей', 'ов', 'ев', 'ей', 'ий', 'ый', 'ой', 'ая', 'яя', 'ое', 'ее', 'ые', 'ие', 'ую', 'юю', 'ом', 'ем', 'ам', 'ям', 'ах', 'ях', 'ию', 'ия', 'ье', 'ья', 'ью', 'ь', 'а', 'я', 'о', 'е', 'и', 'ы', 'у', 'ю', 'й'];
export function stem(w) {
  if (w.length <= 4 || /\d/.test(w) || /[a-z]/.test(w)) return w;
  for (const e of ENDINGS) if (w.endsWith(e) && w.length - e.length >= 4) return w.slice(0, -e.length);
  return w;
}
export const words = (s) => normText(s).split(' ').filter((w) => w.length > 1 && !STOP.has(w));

/** Разбиение Markdown лекции на пункты: заголовок (якорь, номер пункта) + текст до следующего заголовка; длинные — частями */
export function splitPassages(md, { max = 1600 } = {}) {
  const used = new Map(), out = [], stack = [];
  let cur = { heading: '', path: '', anchor: '', clause: '', lines: [] };
  const flush = () => {
    const text = cur.lines.join('\n').trim();
    if (!text && !cur.heading) return;
    const chunks = []; let buf = '';
    // абзацы; слишком длинный абзац (таблица, текст без пустых строк) режется по строкам, затем жёстко по длине
    const paras = [];
    for (const para of text.split(/\n{2,}/)) {
      if (para.length <= max) { paras.push(para); continue; }
      let b2 = '';
      for (const ln of para.split('\n')) { for (let k = 0; k < ln.length; k += max) { const piece = ln.slice(k, k + max); if (b2 && b2.length + piece.length > max) { paras.push(b2); b2 = ''; } b2 += (b2 ? '\n' : '') + piece; } }
      if (b2) paras.push(b2);
    }
    for (const para of paras) { if (buf && buf.length + para.length > max) { chunks.push(buf); buf = ''; } buf += (buf ? '\n\n' : '') + para; }
    if (buf || !chunks.length) chunks.push(buf);
    chunks.forEach((body, i) => { const clause = cur.clause || (/^\s*(\d+(?:\.\d+){0,4})[.)]?\s/.exec(body) || [])[1] || ''; out.push({ heading: cur.heading, path: cur.path, anchor: cur.anchor, clause, part: i, body }); });
  };
  for (const line of String(md || '').split(/\r?\n/)) {
    const m = /^(#{1,4})\s+(.*)/.exec(line);
    if (m) {
      flush(); const h = m[2].replace(/[*_`]/g, '').trim(), lvl = m[1].length;
      while (stack.length && stack[stack.length - 1].lvl >= lvl) stack.pop();
      stack.push({ lvl, h });
      cur = { heading: h, path: stack.map((x) => x.h).join(' / '), anchor: 'h-' + slug(m[2], used), clause: (/^(\d+(?:\.\d+){0,4})\.?\s/.exec(h) || [])[1] || '', lines: [] };
    }
    else cur.lines.push(line);
  }
  flush();
  return out.filter((p) => p.body.trim() || p.heading);
}
/** Словарь документа: уникальные ОСНОВЫ слов (для исправления опечаток; компактнее и не требует обработки при поиске) */
export function vocabOf(texts) {
  const s = new Set();
  for (const t of texts) for (const w of normText(t).split(' ')) if (w.length >= 3 && w.length <= 30 && !/\d/.test(w)) s.add(stem(w));
  return [...s];
}
/** Расстояние Дамерау — Левенштейна (ограниченное) с ранним выходом */
let R0 = new Int32Array(64), R1 = new Int32Array(64), R2 = new Int32Array(64);
export function dist(a, b, lim = 2) {
  const n = a.length, m = b.length;
  if (Math.abs(n - m) > lim) return lim + 1;
  if (m + 1 > R0.length) { R0 = new Int32Array(m + 1); R1 = new Int32Array(m + 1); R2 = new Int32Array(m + 1); }
  let pp = R2, p = R0, c = R1;
  for (let j = 0; j <= m; j++) p[j] = j;
  for (let i = 1; i <= n; i++) {
    c[0] = i; let rowMin = i;
    for (let j = 1; j <= m; j++) {
      let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1));
      if (i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) v = Math.min(v, pp[j - 2] + 1);
      c[j] = v; if (v < rowMin) rowMin = v;
    }
    if (rowMin > lim) return lim + 1;
    const t = pp; pp = p; p = c; c = t;
  }
  return p[m];
}
/** Набор основ словаря: точное вхождение (не префикс). Запоминается на том же массиве. */
const PREP = new WeakMap();
export function prepVocab(vocab) {
  if (vocab && vocab.set && typeof vocab.has === 'function' && !vocab.add) return vocab;
  if (vocab && vocab.has && vocab.add && !Array.isArray(vocab)) return { set: vocab, has: (x) => vocab.has(x) };
  if (PREP.has(vocab)) return PREP.get(vocab);
  const set = new Set(vocab);
  const V = { set, has: (x) => set.has(x) };
  PREP.set(vocab, V);
  return V;
}
const RU = 'абвгдежзийклмнопрстуфхцчшщъыьэюя';
/** Все слова на расстоянии 1 (удаление, вставка, замена, перестановка соседних) */
export function edits1(w) {
  const out = [];
  const n = w.length;
  for (let i = 0; i < n; i++) {
    out.push(w.slice(0, i) + w.slice(i + 1));
    if (i + 1 < n && w[i] !== w[i + 1]) out.push(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2));
    for (let k = 0; k < RU.length; k++) {
      const ch = RU[k];
      if (ch !== w[i]) out.push(w.slice(0, i) + ch + w.slice(i + 1));
      out.push(w.slice(0, i) + ch + w.slice(i));
    }
  }
  for (let k = 0; k < RU.length; k++) out.push(w + RU[k]);
  return out;
}
/** Исправление опечатки: пересечение 1-редакционных вариантов со словарём основ. Без перебора всего словаря (укладывается в лимит CPU). */
export function correct(w, vocab) {
  if (w.length < 4 || /\d/.test(w)) return [];
  const V = prepVocab(vocab), st = stem(w);
  if (V.has(st)) return [];
  const seen = new Set(), hits = [];
  for (const e of edits1(st)) {
    if (e !== st && V.has(e) && !seen.has(e)) { seen.add(e); hits.push(e); if (hits.length >= 5) break; }
  }
  if (!hits.length && st !== w) {
    for (const e of edits1(w)) {
      const se = stem(e);
      if (se !== st && V.has(se) && !seen.has(se)) { seen.add(se); hits.push(se); if (hits.length >= 5) break; }
    }
  }
  return hits.slice(0, 3);
}
/** Синонимы по умолчанию для неисправностей (утверждённый список ведёт администратор: «Метро → Поиск инструкций: синонимы») */
export const DEFAULT_INSTR_SYN = [
  ['поломка', 'сломались', 'поломались', 'неисправность', 'неисправен', 'отказ', 'не работает'],
  ['закрываются', 'закрытие', 'закрыть', 'незакрытие'],
  ['открываются', 'открытие', 'открыть'],
  ['тормоза', 'тормоз', 'тормозов', 'торможение', 'тормозная'],
  ['двери', 'дверь', 'дверей', 'створки'],
];
/** Термины запроса: для каждого слова — набор вариантов основ (слово, синонимы, исправление опечатки).
 *  Фразы из списка синонимов («не работает») распознаются целиком. */
export function queryTerms(q, syn = [], vocab = null) {
  const out = [], seen = new Set();
  const V = vocab ? prepVocab(vocab) : null;
  let text = ' ' + normText(q) + ' ';
  const rows = syn.map((row) => row.map((x) => normText(x)));
  const altsOf = (row) => { const s2 = new Set(); for (const x of row) { const part = x.split(' ').filter((p) => !STOP.has(p)).map(stem).join(' '); if (part) s2.add(part); } return s2; };
  for (const row of rows) for (const x of row) if (x.includes(' ') && text.includes(' ' + x + ' ')) { text = text.replace(' ' + x + ' ', ' '); const key = 'syn:' + row[0]; if (!seen.has(key)) { seen.add(key); out.push({ word: x, alts: [...altsOf(row)], fixed: [] }); } }
  for (const w of words(text)) {
    const st = stem(w); if (seen.has(st)) continue; seen.add(st);
    const alts = new Set([st]);
    for (const row of rows) if (row.some((x) => x === w || stem(x) === st)) for (const a of altsOf(row)) alts.add(a);
    let fixed = [];
    if (V && ![...alts].some((a) => a.includes(' ') || V.has(a))) fixed = correct(w, vocab);
    for (const f of fixed) alts.add(f);
    out.push({ word: w, alts: [...alts], fixed });
  }
  out.phrase = normText(q); // точная фраза запроса («не закрываются двери») поднимает пункт выше
  return out;
}
/** Оценка пункта: все слова запроса (с вариантами) должны встретиться; заголовок весит больше */
export function scorePassage(p, terms) {
  const hn = ' ' + (p.hn ?? normText(p.path || p.heading)), bn = ' ' + (p.norm ?? normText(p.body));
  let sc = 0, hit = 0;
  for (const t of terms) {
    let best = 0;
    for (const a0 of t.alts) { const a = a0.length <= 4 ? ' ' + a0 : a0; const inH = hn.includes(a), inB = bn.includes(a); if (inH || inB) best = Math.max(best, (inH ? 3 : 0) + (inB ? 1 + Math.min(3, bn.split(a).length - 2) * 0.3 : 0) + (a0 === stem(t.word) ? 0.5 : 0)); }
    if (best) { hit++; sc += best; }
  }
  const ph = terms.phrase; if (ph && ph.includes(' ')) { if (hn.includes(ph)) sc += 8; else if (bn.includes(ph)) sc += 4; }
  if (terms.length > 1 && terms.every((t) => t.alts.some((a) => hn.includes(a.length <= 4 ? ' ' + a : a)))) sc += 4; // все слова запроса — в заголовке пункта
  return { hit, sc };
}
/** Шаблоны LIKE для варианта: короткие основы (≤4 букв) — только с начала слова («арс» не находит «барс») */
export const likeOf = (a) => (a.length <= 4 ? [a + '%', '% ' + a + '%'] : ['%' + a + '%']);
/** Выдержка вокруг первого совпадения */
export function excerpt(body, terms, len = 260) {
  const plain = String(body).replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/[#*_`>|]/g, '').replace(/\s+/g, ' ').trim();
  const low = plain.toLowerCase().replace(/ё/g, 'е');
  let pos = -1; for (const t of terms) for (const a of t.alts) { const i = low.indexOf(a); if (i >= 0 && (pos < 0 || i < pos)) pos = i; }
  const start = Math.max(0, pos - 80);
  return (start ? '…' : '') + plain.slice(start, start + len) + (start + len < plain.length ? '…' : '');
}
