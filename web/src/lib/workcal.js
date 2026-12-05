// Производственный календарь: праздничные (нерабочие праздничные) даты по ТК РФ ст. 112 и переносы выходных.
// Для оплаты по ст. 153 у сменного работника важны сами праздничные даты. Владелец может исправить список в настройке 'work_calendar'.
const FIXED = ['01-01', '01-02', '01-03', '01-04', '01-05', '01-06', '01-07', '01-08', '02-23', '03-08', '05-01', '05-09', '06-12', '11-04'];
export const WORKCAL_DEFAULT = {
  note: 'Праздничные даты — ТК РФ ст. 112. Переносы — постановления Правительства РФ на соответствующий год; проверьте перед расчётом.',
  years: {
    2026: { transfers: [{ from: '2026-01-03', to: '2026-01-09' }, { from: '2026-01-04', to: '2026-12-31' }], short: ['2026-03-07', '2026-04-30', '2026-05-08', '2026-06-11', '2026-11-03'], checked: false },
    2027: { transfers: [], short: [], checked: false },
  },
};
export function holidaysOf(cal, year) {
  const y = (cal?.years || {})[year] || {};
  if (Array.isArray(y.holidays) && y.holidays.length) return y.holidays;
  return FIXED.map((d) => `${year}-${d}`);
}
const NAMES = { '01-07': 'Рождество Христово', '02-23': 'День защитника Отечества', '03-08': 'Международный женский день', '05-01': 'Праздник Весны и Труда', '05-09': 'День Победы', '06-12': 'День России', '11-04': 'День народного единства' };
export const holidayName = (d) => NAMES[d.slice(5)] || (d.slice(5, 7) === '01' && Number(d.slice(8)) <= 8 ? 'Новогодние каникулы' : 'Праздничный день');
/** Праздничные даты: импортированный/настроенный календарь + ручные отметки главного администратора (cal.overrides {date: {on, name}}).
 *  Снятая отметка возвращает результат источника. У множества есть names: Map(date → название). Норма и тип дня метро от этого не меняются. */
export function holidaySet(cal, years) {
  const s = new Set(); s.names = new Map(); s.manual = new Map();
  for (const y of years) for (const d of holidaysOf(cal, y)) { s.add(d); s.names.set(d, holidayName(d)); }
  for (const [d, o] of Object.entries(cal?.overrides || {})) { s.manual.set(d, o); if (o.on) { s.add(d); s.names.set(d, o.name || 'Праздничный день'); } else { s.delete(d); s.names.delete(d); } }
  return s;
}
/** Как раскладывать праздничные даты по шаблонам смен: 'weekend' (по умолчанию) или 'weekday'. cfg = settings.layouts.holidays {default, by_date}.
 *  Возвращает тот же Set с методом mode(date). */
export function withHolidayModes(set, cfg) {
  const def = cfg?.default === 'weekday' ? 'weekday' : 'weekend', by = cfg?.by_date || {};
  set.mode = (d) => (by[d] === 'weekday' || by[d] === 'weekend' ? by[d] : def);
  return set;
}
/** Перенесённые нерабочие дни (для пятидневки; у сменного работника выходные — по графику) */
export function transferDays(cal, year) { return ((cal?.years || {})[year]?.transfers || []).map((t) => t.to); }
