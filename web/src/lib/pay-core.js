// Конструктор начислений «как в Excel»: формулы с понятными именами показателей.
// Поддержка: + − × / ( ), сравнения, if(условие; да; нет), min, max, round(x; знаков), scale(x; порог1; знач1; порог2; знач2 …).
// Деление на ноль, неизвестное имя, циклическая зависимость и недостающие исходные данные — ошибка с причиной (ноль не подставляется).
export const VARS = {
  salary: 'Оклад, ₽', rate_hour: 'Часовая ставка, ₽', norm_hours: 'Норма часов месяца', hours_work: 'Отработано, ч', hours_paid: 'Оплачиваемые, ч',
  hours_night: 'Ночные (22–06), ч', hours_evening: 'Вечерние, ч', hours_holiday: 'В праздничные даты, ч', hours_dayoff: 'В собственный выходной, ч',
  shifts: 'Число смен', split_shifts: 'Смен с разрывом', gap_hours: 'Длительность разрывов, ч', split_base_hours: 'База разрывной доплаты (по таблице кодов), ч',
  seniority_years: 'Стаж, лет', night_pct: 'Ночная доплата, %', evening_pct: 'Вечерняя доплата, %', split_pct: 'Разрывная доплата, %', harm_pct: 'Вредность, %', bonus_pct: 'Премия, %', class_pct: 'Старшинство (класс), %', seniority_base: 'База старшинства, ₽',
};
function tokenize(s) {
  const out = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.,]/.test(c) && !(c === ',' && out.length && out[out.length - 1].t === 'num')) {
      let j = i; while (j < s.length && /[0-9.,]/.test(s[j])) j++;
      const raw = s.slice(i, j); // запятая внутри числа — десятичный разделитель («7,5»)
      if (/^\d+,\d+$/.test(raw) || /^\d+(\.\d+)?$/.test(raw)) { out.push({ t: 'num', v: Number(raw.replace(',', '.')) }); i = j; continue; }
      if (/^\d+,$/.test(raw)) { out.push({ t: 'num', v: Number(raw.slice(0, -1)) }); out.push({ t: 'op', v: ';' }); i = j; continue; }
      throw new Error(`Неверное число «${raw}»`);
    }
    if (/[A-Za-z_а-яА-ЯёЁ]/.test(c)) { let j = i; while (j < s.length && /[A-Za-z0-9_а-яА-ЯёЁ]/.test(s[j])) j++; out.push({ t: 'id', v: s.slice(i, j) }); i = j; continue; }
    const two = s.slice(i, i + 2);
    if (['>=', '<=', '==', '!=', '<>'].includes(two)) { out.push({ t: 'op', v: two === '<>' ? '!=' : two }); i += 2; continue; }
    if ('+-*/()<>;,×÷%'.includes(c)) { out.push({ t: 'op', v: c === '×' ? '*' : c === '÷' ? '/' : c === ',' ? ';' : c }); i++; continue; }
    throw new Error(`Непонятный символ «${c}»`);
  }
  return out;
}
/** Разбор в дерево (без eval) */
export function parse(src) {
  const tk = tokenize(String(src || '')); let p = 0;
  const peek = () => tk[p], eat = (v) => { if (tk[p]?.v !== v) throw new Error(`Ожидалось «${v}»`); p++; };
  const prim = () => {
    const t = tk[p++];
    if (!t) throw new Error('Формула обрывается');
    if (t.t === 'num') return { n: t.v };
    if (t.v === '(') { const e = cmp(); eat(')'); return e; }
    if (t.v === '-') return { op: 'neg', a: prim() };
    if (t.t === 'id') {
      if (peek()?.v === '(') { p++; const args = []; if (peek()?.v !== ')') { args.push(cmp()); while (peek()?.v === ';') { p++; args.push(cmp()); } } eat(')'); return { fn: t.v.toLowerCase(), args }; }
      return { v: t.v };
    }
    throw new Error(`Неожиданное «${t.v}»`);
  };
  const post = () => { let a = prim(); while (peek()?.v === '%') { p++; a = { op: '*', a, b: { n: 0.01 } }; } return a; };
  const mul = () => { let a = post(); while (['*', '/'].includes(peek()?.v)) { const o = tk[p++].v; a = { op: o, a, b: post() }; } return a; };
  const add = () => { let a = mul(); while (['+', '-'].includes(peek()?.v)) { const o = tk[p++].v; a = { op: o, a, b: mul() }; } return a; };
  const cmp = () => { let a = add(); while (['>', '<', '>=', '<=', '==', '!='].includes(peek()?.v)) { const o = tk[p++].v; a = { op: o, a, b: add() }; } return a; };
  const e = cmp();
  if (p < tk.length) throw new Error(`Лишнее «${tk[p].v}»`);
  return e;
}
export function refs(node, out = new Set()) {
  if (!node) return out;
  if (node.v) out.add(node.v);
  if (node.a) refs(node.a, out); if (node.b) refs(node.b, out);
  (node.args || []).forEach((x) => refs(x, out));
  return out;
}
export function evaluate(node, env) {
  const ev = (n) => evaluate(n, env);
  if ('n' in node) return node.n;
  if (node.v) { if (!(node.v in env)) throw new Error(`Неизвестный показатель «${node.v}»`); const x = env[node.v]; if (x == null || Number.isNaN(x)) throw new Error(`Не задано: ${VARS[node.v] || node.v}`); return x; }
  if (node.fn) {
    const f = node.fn, a = node.args;
    if (f === 'if' || f === 'если') { if (a.length !== 3) throw new Error('if(условие; да; нет)'); return ev(a[0]) ? ev(a[1]) : ev(a[2]); }
    const v = a.map(ev);
    if (f === 'min' || f === 'мин') return Math.min(...v);
    if (f === 'max' || f === 'макс') return Math.max(...v);
    if (f === 'round' || f === 'окр') { const k = 10 ** (v[1] || 0); return Math.round(v[0] * k) / k; }
    if (f === 'scale' || f === 'шкала') { let r = 0; for (let i = 1; i + 1 < v.length; i += 2) if (v[0] >= v[i]) r = v[i + 1]; return r; }
    throw new Error(`Неизвестная функция «${f}»`);
  }
  const A = ev(node.a);
  if (node.op === 'neg') return -A;
  const B = ev(node.b);
  switch (node.op) {
    case '+': return A + B; case '-': return A - B; case '*': return A * B;
    case '/': if (B === 0) throw new Error('Деление на ноль'); return A / B;
    case '>': return +(A > B); case '<': return +(A < B); case '>=': return +(A >= B); case '<=': return +(A <= B); case '==': return +(A === B); case '!=': return +(A !== B);
  }
  throw new Error('Ошибка формулы');
}

/** Расчёт всех строк. lines: [{key,title,formula,enabled,valid_from,valid_to,order,source,unit,status}], vars: {...}. Возвращает строки с суммой или причиной. */
export function computePay(lines, vars, month) {
  const act = lines.filter((l) => l.enabled !== false && (!l.valid_from || l.valid_from.slice(0, 7) <= month) && (!l.valid_to || l.valid_to.slice(0, 7) >= month));
  const parsed = new Map(), errors = new Map();
  for (const l of act) { try { parsed.set(l.key, parse(l.formula)); } catch (e) { errors.set(l.key, 'Ошибка в формуле: ' + e.message); } }
  // порядок по зависимостям, циклы запрещены
  const keys = new Set(act.map((l) => l.key)), order = [], state = {};
  const visit = (k, path) => {
    if (state[k] === 2) return; if (state[k] === 1) throw new Error('Циклическая зависимость: ' + [...path, k].join(' → '));
    state[k] = 1; const n = parsed.get(k); if (n) for (const r of refs(n)) if (keys.has(r)) visit(r, [...path, k]); state[k] = 2; order.push(k);
  };
  for (const l of [...act].sort((a, b) => (a.order || 0) - (b.order || 0))) { try { visit(l.key, []); } catch (e) { errors.set(l.key, e.message); } }
  const env = { ...vars }, res = {};
  for (const k of order) {
    if (errors.has(k)) { env[k] = null; continue; }
    const l = act.find((x) => x.key === k);
    if (l.status === 'needs_rule') { errors.set(k, l.missing_text || 'Правило не настроено'); env[k] = null; continue; }
    try { const v = evaluate(parsed.get(k), env); env[k] = Math.round(v * 100) / 100; res[k] = env[k]; } catch (e) { errors.set(k, e.message); env[k] = null; }
  }
  const rows = act.sort((a, b) => (a.order || 0) - (b.order || 0)).map((l) => ({ ...l, amount: res[l.key] ?? null, error: errors.get(l.key) || null, refs: parsed.get(l.key) ? [...refs(parsed.get(l.key))] : [] }));
  const total = rows.filter((r) => r.amount != null && r.in_total !== false).reduce((s, r) => s + r.amount, 0);
  return { rows, total: Math.round(total * 100) / 100, incomplete: rows.some((r) => r.error && r.in_total !== false) };
}

/** Единое правило вечерних часов (раньше настройка была пустой → «Правило вечерней доплаты не настроено») */
export const EVENING_RULE = { start: '16:00', end: '22:00', pct: 20, k: 1.12, types: [], base: 'rate_hour', source: 'ТЗ: вид 90 — 20 % × 1,12 за часы на линии 16:00–22:00' };
/** Правило вечерних из настройки; пустое значение (старые сохранения с evening: null) → единое правило */
export const eveningRule = (pay) => (pay && pay.evening && pay.evening.start ? pay.evening : EVENING_RULE);
/** Правила по умолчанию: подтверждённые нормы ТК РФ отдельно от ожидающих локальных документов */
/** Куда входит надбавка «Старший машинист 5 %» — по умолчанию никуда; включается в настройках правил зарплаты */
export const SENIOR_IN_DEFAULT = { bonus: false, district: false, advance: false };
export const DEFAULT_PAY = {
  senior_in: SENIOR_IN_DEFAULT,
  night: { start: '22:00', end: '06:00', pct: 20, source: 'ТК РФ ст. 96, 154; постановление Правительства РФ № 436 от 04.04.2025 (не менее 20 % часовой ставки за каждый ночной час)' },
  // ТЗ-2, стр. 3: вид 90 = С × часы на линии 16:00–22:00 × 20 % × 1,12; 22:00 уже ночь. Одно правило для месяца, смены и расшифровки.
  evening: EVENING_RULE,
  code_map: [
    { match: 'prefix', value: '3', kind: 'split_part1', metric: 'paid_all', status: 'draft', note: 'Из диктовки: «3…» — первая часть разделённого дня (ждёт подтверждения локальным документом)' },
    { match: 'prefix', value: '1', kind: 'split_part2', metric: 'paid_all', status: 'draft', note: 'Из диктовки: «1…» — вторая часть разделённого дня (ждёт подтверждения)' },
  ],
  lines: [
    { key: 'base', title: 'Основная оплата', formula: 'rate_hour * hours_paid', unit: '₽', order: 1, source: 'Тариф × оплачиваемые часы (часовая ставка — из личных данных)', status: 'confirmed' },
    { key: 'night', title: 'Ночные', formula: 'rate_hour * hours_night * night_pct / 100', unit: '₽', order: 2, source: 'ТК РФ ст. 96, 154; ПП РФ № 436 от 04.04.2025', status: 'confirmed' },
    { key: 'evening', title: 'Вечерние', formula: 'rate_hour * hours_evening * evening_pct / 100 * 1.12', unit: '₽', order: 3, status: 'confirmed', source: 'Локальный документ работодателя (не введён)' },
    { key: 'split', title: 'Разрывные', formula: 'rate_hour * split_base_hours * split_pct / 100', unit: '₽', order: 4, status: 'needs_rule', missing_text: 'Нужен локальный документ: ставка и база разрывной доплаты (ТК РФ ст. 105, приказ Минтранса № 190)', source: 'ТК РФ ст. 105; приказ Минтранса России № 190 от 04.05.2026 (ред. 20.08.2026); локальные документы' },
    { key: 'holiday', title: 'Праздничные', formula: 'rate_hour * hours_holiday', unit: '₽', order: 5, source: 'ТК РФ ст. 153: не менее двойной оплаты — сверх основной ещё одна ставка за час', status: 'confirmed' },
    { key: 'class', title: 'Старшинство (класс)', formula: 'seniority_base * class_pct / 100', unit: '₽', order: 6, status: 'draft', source: 'Пример редактора: база 50 000 ₽ × 5 % = 2 500 ₽. Для конкретного машиниста — подтверждённые параметры.' },
    { key: 'seniority', title: 'Стаж', formula: 'salary * scale(seniority_years; 1; 0,05; 3; 0,1; 5; 0,15)', unit: '₽', order: 7, status: 'needs_rule', missing_text: 'Шкала стажа работодателя не введена', source: 'Локальный документ (шкала — пример)' },
    { key: 'harm', title: 'Вредность', formula: 'base * harm_pct / 100', unit: '₽', order: 8, status: 'needs_rule', missing_text: 'Процент за вредные условия не введён', source: 'Результаты СОУТ / локальный документ' },
    { key: 'bonus', title: 'Премия', formula: '(base + night) * bonus_pct / 100', unit: '₽', order: 9, status: 'needs_rule', missing_text: 'Положение о премировании не введено', source: 'Положение о премировании' },
  ],
};
/** Подходит ли смена под строку таблицы соответствий кодов */
export function codeMatch(map, data) {
  const code = String(data?.code || '');
  return (map || []).filter((m) => m.status !== 'off').find((m) => (m.match === 'exact' && code === m.value) || (m.match === 'prefix' && m.value && code.startsWith(m.value)) || (m.match === 'mark' && (data?.marks || []).includes(m.value))) || null;
}
