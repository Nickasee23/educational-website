// Нормы рабочего времени РФ по производственному календарю (пятидневка, 40 ч в неделю).
// Источник по умолчанию — xmlcalendar.ru (JSON по годам): перечислены НЕрабочие дни месяца; «*» — сокращённый предпраздничный
// рабочий день (−1 ч), «+» — перенесённый выходной. Рабочие дни = все остальные. Норма месяца = 8 ч × рабочие дни − сокращения.
// Проверка: 3 месяца = квартал, 4 квартала = год (по построению), сверка с опубликованными итогами при их наличии.
export const NORM_SOURCE = (year) => `https://xmlcalendar.ru/data/ru/${year}/calendar.json`;
export const NORM_PAGE = 'https://xmlcalendar.ru/';
const dim = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** Разбор JSON источника → { year, months:[{m, days_work, short, norm}], quarters:[4], year_total, holidays:[iso], short_days:[iso] } или исключение */
export function normsFromXmlcalendar(json, expectYear) {
  const year = Number(json?.year);
  if (!year || (expectYear && year !== Number(expectYear))) throw new Error('Источник вернул другой год');
  if (!Array.isArray(json.months) || json.months.length !== 12) throw new Error('В источнике нет 12 месяцев');
  const months = [], holidays = [], short_days = [];
  for (let m = 1; m <= 12; m++) {
    const rec = json.months.find((x) => Number(x.month) === m);
    if (!rec || typeof rec.days !== 'string') throw new Error(`Нет данных за месяц ${m}`);
    const off = new Set(), short = new Set();
    for (const tok of rec.days.split(',').map((t) => t.trim()).filter(Boolean)) {
      const mt = /^(\d{1,2})([*+]?)$/.exec(tok); if (!mt) throw new Error(`Непонятная запись «${tok}» в месяце ${m}`);
      const d = Number(mt[1]); if (d < 1 || d > dim(year, m)) throw new Error(`Нет такой даты ${d}.${m}`);
      if (mt[2] === '*') short.add(d); else off.add(d);
    }
    let work = 0; for (let d = 1; d <= dim(year, m); d++) if (!off.has(d)) work++;
    const iso = (d) => `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    for (const d of off) holidays.push(iso(d)); for (const d of short) short_days.push(iso(d));
    months.push({ m, days_work: work, short: short.size, norm: work * 8 - short.size });
  }
  const quarters = [0, 1, 2, 3].map((q) => months.slice(q * 3, q * 3 + 3).reduce((s, x) => s + x.norm, 0));
  const year_total = quarters.reduce((s, x) => s + x, 0);
  if (months.reduce((s, x) => s + x.norm, 0) !== year_total) throw new Error('Сумма месяцев не равна годовой');
  if (months.some((x) => x.norm < 80 || x.norm > 200)) throw new Error('Норма месяца вне разумных пределов — данные не приняты');
  return { year, months, quarters, year_total, nonworking_days: holidays.sort(), short_days: short_days.sort() };
}
/** Опубликованные итоги для сверки (контрольная таблица ТЗ и производственный календарь 2026) */
export const PUBLISHED_TOTALS = { 2026: { quarters: [440, 493, 528, 511], year: 1972 } };
export function checkPublished(n) {
  const p = PUBLISHED_TOTALS[n.year]; if (!p) return { checked: false };
  const ok = p.year === n.year_total && p.quarters.every((q, i) => q === n.quarters[i]);
  return { checked: true, ok, expected: p };
}
