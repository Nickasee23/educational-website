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
/** Синонимы и жаргон по умолчанию (утверждённый список дополняет администратор: «Метро → Поиск инструкций: синонимы»).
 *  Строка — одна группа: любое слово группы находит пункты с любым другим. Корни («отключ») совпадают с любой формой. */
export const DEFAULT_INSTR_SYN = [
  // общие неисправности
  ['поломка', 'сломались', 'сломался', 'сломалось', 'поломались', 'неисправность', 'неисправности', 'неисправен', 'неисправна', 'отказ', 'не работает', 'глючит', 'косяк', 'барахлит'],
  ['закрываются', 'закрытие', 'закрыть', 'незакрытие', 'не закрылись', 'закрылись'],
  ['открываются', 'открытие', 'открыть', 'открылись', 'неоткрытие', 'не открылись'],
  ['тормоза', 'тормоз', 'тормозов', 'торможение', 'тормозная', 'тормозит', 'затормозил'],
  ['двери', 'дверь', 'дверей', 'створки', 'створка'],
  // автоматы защиты: «выбивает автомат» = «автомат отключился/сработал»
  ['выбивает', 'выбило', 'выбил', 'выбьет', 'выбивать', 'выбит', 'вышибает', 'вышибло', 'вылетает', 'вылетел', 'отключ', 'отключился', 'отключается', 'отключение', 'сработ', 'сработал', 'срабатывает', 'срабатывание', 'отпал', 'отпадает'],
  ['автомат', 'автоматы', 'автоматов', 'автоматический выключатель', 'автоматического выключателя', 'выключатель автоматический', 'предохранитель', 'пробки'],
  ['включить', 'включается', 'включение', 'включил', 'взвести', 'взвёл', 'восстановить', 'восстанавливается'],
  // реле, БВ, ход
  ['рп', 'реле перегрузки', 'перегрузка', 'перегрузки'],
  ['бв', 'быстродействующий выключатель', 'быстродействующего выключателя'],
  ['нет хода', 'не едет', 'не идет', 'не тянет', 'не собирается схема', 'схема не собирается', 'сбор схемы', 'ход', 'тяга', 'не набирает', 'не разгоняется'],
  ['встал', 'остановился', 'остановка', 'вынужденная остановка'],
  ['юз', 'юзом', 'заклинивание', 'заклинило', 'ползун'],
  ['боксование', 'буксование', 'буксует', 'боксует'],
  // пневматика
  ['тм', 'тормозная магистраль', 'тормозной магистрали'],
  ['нм', 'напорная магистраль', 'напорной магистрали'],
  ['мк', 'мотор-компрессор', 'мотор компрессор', 'компрессор', 'компрессора'],
  ['давление', 'давления', 'падает давление', 'упало давление', 'манометр', 'атмосфер'],
  ['утечка', 'утечки', 'травит', 'шипит', 'свищ', 'выход воздуха'],
  ['кран машиниста', 'кран 334', 'крм'],
  ['стоп-кран', 'стоп кран', 'кран экстренного торможения', 'экстренное торможение', 'экстренный тормоз', 'экстренное'],
  ['разобщительный кран', 'разобщительного крана', 'разобщительный'],
  ['ручник', 'стояночный тормоз', 'ручной тормоз', 'башмак', 'тормозной башмак', 'закрепление', 'закрепить'],
  ['колодки', 'колодка', 'тормозные колодки'],
  // управление
  ['ру', 'резервное управление', 'резервного управления', 'резерв', 'крру'],
  ['кв', 'контроллер машиниста', 'контроллер'],
  ['вуд', 'выключатель управления дверями'],
  ['кру', 'кран резервного управления'],
  ['ду', 'двухстороннее управление'],
  ['арс', 'алс', 'алс-арс', 'барс', 'автостоп', 'автоведение', 'уос'],
  ['пвс', 'бригада пвс', 'помощь', 'вспомогательный поезд', 'восстановительная'],
  ['ска', 'скорость', 'скорости', 'ограничение скорости', 'допускаемая скорость'],
  // электрика
  ['свет', 'освещение', 'лампы', 'лампа', 'лампочки', 'светильник', 'светильники', 'не горит', 'погас', 'погасло', 'темно'],
  ['акб', 'батарея', 'аккумулятор', 'аккумуляторная батарея', 'вб', 'подзаряд'],
  ['дип', 'бпсн', 'преобразователь', 'источник питания'],
  ['кз', 'к.з', 'короткое замыкание', 'замыкание', 'коротит', 'искрит', 'искрение'],
  ['обрыв', 'оборвался', 'обрыв провода', 'нет контакта'],
  ['напряжение', 'напряжения', 'контактный рельс', 'контактного рельса', 'снятие напряжения', 'снять напряжение', 'обесточить', 'обесточен', 'нет напряжения', '825'],
  ['тр', 'токоприемник', 'токоприёмник', 'токоприемники', 'башмак токоприемника'],
  // пожар, пассажиры
  ['пожар', 'возгорание', 'загорание', 'горит', 'задымление', 'дым', 'дымит', 'запах гари', 'гарь', 'огонь', 'игла', 'асотп'],
  ['огнетушитель', 'огнетушители', 'тушение', 'тушить'],
  ['пассажир', 'пассажиры', 'пассажиров', 'люди', 'человек'],
  ['упал', 'падение', 'упавший', 'на путях', 'на путь', 'человек на путях', 'люди на путях'],
  ['вывод пассажиров', 'эвакуация', 'эвакуировать', 'вывести пассажиров', 'высадка', 'высадить'],
  ['плохо', 'стало плохо', 'вызов скорой', 'медицинская помощь', 'травма', 'пострадавший'],
  ['подозрительный предмет', 'подозрительные предметы', 'бесхозный', 'бесхозная вещь', 'взрывное', 'забытая вещь'],
  ['связь', 'радио', 'радиосвязь', 'рация', 'не слышно', 'нет связи', 'поездная радиосвязь', 'диспетчер', 'дсц', 'дцх'],
  // путь и сигналы
  ['светофор', 'сигнал', 'сигналы', 'показание', 'запрещающий', 'красный', 'красный огонь', 'проезд'],
  ['стрелка', 'стрелочный перевод', 'стрелки', 'стрелочный'],
  ['излом', 'лопнул рельс', 'трещина', 'выбоина', 'рельс'],
  ['тоннель', 'перегон', 'на перегоне', 'в тоннеле'],
  ['тупик', 'оборот', 'оборотный тупик', 'отстой'],
  ['депо', 'электродепо'],
  ['маневры', 'маневровая работа', 'маневровый', 'маневр'],
  // подвижной состав и персонал
  ['головной вагон', 'головной', 'хвостовой', 'хвост', 'кабина'],
  ['сцеп', 'сцепка', 'сцепление', 'расцеп', 'автосцепка', 'расцепка'],
  ['машинист', 'машиниста', 'тчм', 'мч', 'помощник', 'помощник машиниста'],
  ['дсп', 'дежурный по станции', 'дежурный', 'дежурная'],
  ['пте', 'правила технической эксплуатации'],
  ['идп', 'инструкция по движению поездов', 'движение поездов'],
  ['иси', 'инструкция по сигнализации', 'сигнализация'],
  ['охрана труда', 'техника безопасности', 'электробезопасность'],
  ['доклад', 'доложить', 'сообщить', 'сообщение', 'передать'],
];
const LAT2CYR = { a: 'а', b: 'в', c: 'с', e: 'е', h: 'н', k: 'к', m: 'м', o: 'о', p: 'р', t: 'т', x: 'х', y: 'у' };
const CYR2LAT = { а: 'a', в: 'b', с: 'c', е: 'e', н: 'h', к: 'k', м: 'm', о: 'o', р: 'p', т: 't', х: 'x', у: 'y' };
/** Коды аппаратов («А21», «A-21», «а 21», «SF-6»): буквы-двойники латиницы → кириллица (если все буквы — двойники), без пробела и дефиса перед цифрами */
const toCyr = (l) => ([...l].every((ch) => LAT2CYR[ch] || /[а-я]/.test(ch)) ? l.replace(/[a-z]/g, (ch) => LAT2CYR[ch]) : l);
export function normCodes(t) {
  // дефис и «A21» — до 4 букв; пробел только у короткого кода («а 21», «sf 6»), чтобы «сбор 5» не склеивался
  return String(t)
    .replace(/(^|\s)([a-zа-я]{1,4})-(\d{1,3})(?=\s|$)/g, (m, s0, l, d) => s0 + toCyr(l) + d)
    .replace(/(^|\s)([a-zа-я]{1,2})\s+(\d{1,3})(?=\s|$)/g, (m, s0, l, d) => s0 + toCyr(l) + d)
    .replace(/(^|\s)([a-z]{1,4})(\d{1,3})(?=\s|$)/g, (m, s0, l, d) => s0 + toCyr(l) + d);
}
const CODE_RE = /^([a-zа-я]{1,4})(\d{1,3})$/;
/** Написания кода в тексте: «а21», «а-21», двойником латиницей «a21», «a-21»; «sf6», «sf-6» */
export function codeVariants(w) {
  const m = CODE_RE.exec(w); if (!m) return [w];
  const [, l, d] = m;
  const other = /[а-я]/.test(l) ? ([...l].every((ch) => CYR2LAT[ch]) ? [...l].map((ch) => CYR2LAT[ch]).join('') : null) : toCyr(l) !== l ? toCyr(l) : null;
  return [l + d, l + '-' + d, ...(other ? [other + d, other + '-' + d] : [])];
}
// общие слова, которые при наличии кода аппарата не обязательны («выбивает автомат А21» — в тексте просто «А-21 отключился»)
const GENERIC_WITH_CODE = new Set(['автомат', 'автоматическ', 'выключател', 'аппарат', 'защит', 'кнопк', 'реле', 'провод']);
const ROWS = new WeakMap();
const normRows = (syn) => { let r = ROWS.get(syn); if (!r) { r = syn.map((row) => row.map((x) => normText(x))); ROWS.set(syn, r); } return r; };
/** Термины запроса: для каждого слова — набор вариантов основ (слово, синонимы, исправление опечатки, написания кода).
 *  Фразы из списка синонимов («не работает») распознаются целиком. optional — слово не обязательно (только поднимает пункт). */
export function queryTerms(q, syn = [], vocab = null) {
  const out = [], seen = new Set();
  const V = vocab ? prepVocab(vocab) : null;
  const qn = normCodes(normText(q));
  let text = ' ' + qn + ' ';
  const rows = normRows(syn);
  const altsOf = (row) => { const s2 = new Set(); for (const x of row) { const part = x.split(' ').filter((p) => !STOP.has(p)).map(stem).join(' '); if (part) s2.add(part); } return s2; };
  const used = new Set(); // группы, уже взятые целиком (по фразе или другому слову той же группы)
  for (const row of rows) for (const x of row) if (x.includes(' ') && text.includes(' ' + x + ' ')) { text = text.replace(' ' + x + ' ', ' '); if (!used.has(row)) { used.add(row); out.push({ word: x, alts: [...altsOf(row)], fixed: [] }); } }
  for (const w of words(text)) {
    const st = stem(w); if (seen.has(st)) continue; seen.add(st);
    const mine = rows.filter((row) => row.some((x) => x === w || stem(x) === st));
    if (mine.length && mine.every((row) => used.has(row))) continue;
    mine.forEach((row) => used.add(row));
    if (CODE_RE.test(w)) { out.push({ word: w, alts: codeVariants(w), fixed: [], code: true }); continue; }
    const alts = new Set([st]);
    for (const row of mine) for (const a of altsOf(row)) alts.add(a);
    let fixed = [];
    if (V && ![...alts].some((a) => a.includes(' ') || V.has(a))) fixed = correct(w, vocab);
    for (const f of fixed) alts.add(f);
    // лишние варианты: «отключился» уже покрыт «отключ» (меньше проверок — меньше CPU)
    const arr = [...alts], keep = arr.filter((a) => a === st || !arr.some((b) => b !== a && b.length >= 5 && a.startsWith(b)));
    out.push({ word: w, alts: keep, fixed });
  }
  if (out.some((t) => t.code)) for (const t of out) if (!t.code && [...GENERIC_WITH_CODE].some((g) => stem(t.word).startsWith(g))) t.optional = true;
  out.phrase = qn; // точная фраза запроса («не закрываются двери») поднимает пункт выше
  return out;
}
/** Сколько слов запроса обязательно должно совпасть */
export const requiredCount = (terms) => terms.filter((t) => !t.optional).length;
// вхождение варианта: короткий — с начала слова, из 2 букв — целым словом; код с цифрой на конце — не продолжается цифрой («а21» ≠ «а210»).
// Возвращает позиции (не больше max) — для подсчёта и близости слов.
function occ(hay, a0, max = 4) {
  const a = a0.length <= 4 ? ' ' + a0 : a0, dig = /\d$/.test(a0), word = a0.length <= 2, out = [];
  let i = hay.indexOf(a);
  while (i >= 0 && out.length < max) { const nx = hay[i + a.length] || ' '; if (word ? !/[\p{L}\p{N}]/u.test(nx) : !dig || !/\d/.test(nx)) out.push(i); i = hay.indexOf(a, i + 1); }
  return out;
}
/** Оценка пункта: все обязательные слова запроса (с вариантами) должны встретиться; заголовок весит больше,
 *  точное слово запроса — больше синонима, слова рядом (в одной строке перечня неисправностей) — ещё выше */
export function scorePassage(p, terms) {
  const hn = ' ' + (p.hn ?? normText(p.path || p.heading)), bn = ' ' + (p.norm ?? normText(p.body));
  let sc = 0, hit = 0;
  const pos = [];
  for (const t of terms) {
    let best = 0, tp = [];
    const own = stem(t.word);
    for (const a0 of t.alts) {
      const inH = occ(hn, a0, 1).length > 0, oB = occ(bn, a0, 12);
      if (!inH && !oB.length) continue;
      if (!t.optional) tp = tp.concat(oB);
      const base = (inH ? 3 : 0) + (oB.length ? 1 + Math.min(3, oB.length - 1) * 0.3 : 0);
      best = Math.max(best, (t.code || a0 === own || a0 === t.word ? base + 0.5 : base * 0.7) + (t.code ? 2 : 0));
    }
    if (best) { if (!t.optional) { hit++; pos.push(tp); } sc += t.optional ? best * 0.5 : best; }
  }
  // близость: все обязательные слова в окне 120 знаков (например «А-21 отключился»)
  if (pos.length > 1 && pos.every((x) => x.length)) {
    const [first, ...rest] = [...pos].sort((x, y) => x.length - y.length);
    let bestW = Infinity;
    for (const i of first) { let w = 0; for (const r of rest) { let d = Infinity; for (const j of r) d = Math.min(d, Math.abs(j - i)); w = Math.max(w, d); } bestW = Math.min(bestW, w); }
    if (bestW <= 40) sc += 8; else if (bestW <= 120) sc += 5;
  }
  const ph = terms.phrase; if (ph && ph.includes(' ')) { if (hn.includes(ph)) sc += 8; else if (bn.includes(ph)) sc += 4; }
  const req = terms.filter((t) => !t.optional);
  if (req.length > 1 && req.every((t) => t.alts.some((a) => occ(hn, a, 1).length))) sc += 4; // все слова запроса — в заголовке пункта
  return { hit, sc };
}
/** Шаблоны LIKE для варианта: короткие основы (≤4 букв) — только с начала слова («арс» не находит «барс»); сокращения из 2 букв («тр», «рп») — только целым словом */
export const likeOf = (a) => (a.length <= 2 ? ['% ' + a + ' %', a + ' %', '% ' + a + '-%', '% ' + a] : a.length <= 4 ? [a + '%', '% ' + a + '%'] : ['%' + a + '%']);
/** Выдержка вокруг первого совпадения */
export function excerpt(body, terms, len = 260) {
  const plain = String(body).replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/[#*_`>|]/g, '').replace(/\s+/g, ' ').trim();
  const low = plain.toLowerCase().replace(/ё/g, 'е');
  let pos = -1; for (const t of terms) for (const a of t.alts) { const i = low.indexOf(a); if (i >= 0 && (pos < 0 || i < pos)) pos = i; }
  // лучше — место, где обязательные слова стоят рядом («А-21 отключился»)
  const req = terms.filter((t) => !t.optional);
  if (req.length > 1) {
    const hay = ' ' + low.replace(/[^\p{L}\p{N}.\-]+/gu, ' ');
    const P = req.map((t) => t.alts.flatMap((a) => occ(hay, a, 12)));
    if (P.every((x) => x.length)) {
      const [first, ...rest] = [...P].sort((x, y) => x.length - y.length);
      let bw = Infinity, bi = -1;
      for (const i of first) { let w = 0, lo = i; for (const r of rest) { let d = Infinity, jj = i; for (const j of r) if (Math.abs(j - i) < d) { d = Math.abs(j - i); jj = j; } w = Math.max(w, d); lo = Math.min(lo, jj); } if (w < bw) { bw = w; bi = lo; } }
      if (bw <= 120 && bi >= 0) pos = Math.max(0, bi - 1);
    }
  }
  const start = Math.max(0, pos - 80);
  return (start ? '…' : '') + plain.slice(start, start + len) + (start + len < plain.length ? '…' : '');
}
