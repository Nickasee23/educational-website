// Наборы раскладок с периодом действия (settings.layouts). Текущий набор 2026 действует до 31.12.2026;
// новый набор с 01.01.2027 добавляется в админке данными (период + строки с layout_set), без изменения кода.
export const LAYOUTS_DEFAULT = {
  sets: [{ id: '2026', title: 'Раскладки 2026 года', from: null, to: '2026-12-31', after_end: 'keep', note: 'Разъяснения рабочего дня (вариант № 7) и выходного дня (вариант № 3), таблицы переходов' }],
  next_note: 'С 01.01.2027 будут новые раскладки.',
  // праздничные даты по умолчанию раскладываются как выходной; для отдельной даты можно выбрать «будний» (by_date: {'2026-05-01': 'weekday'})
  holidays: { default: 'weekend', by_date: {} },
};
export const layoutsOf = (settings) => {
  const L = settings?.layouts;
  return L && Array.isArray(L.sets) && L.sets.length ? { ...LAYOUTS_DEFAULT, ...L, holidays: { ...LAYOUTS_DEFAULT.holidays, ...(L.holidays || {}) } } : LAYOUTS_DEFAULT;
};
const ru = (iso) => (iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : '');
/** Надпись о сроке действия на дату today ('YYYY-MM-DD'): {tone, text, set} */
export function layoutNotice(settings, today) {
  const L = layoutsOf(settings);
  const sets = [...L.sets].sort((a, b) => String(a.from || '').localeCompare(String(b.from || '')));
  const cur = sets.filter((s) => (!s.from || s.from <= today) && (!s.to || s.to >= today)).pop();
  const next = sets.find((s) => s.from && s.from > today);
  if (cur) {
    const tail = next ? ` С ${ru(next.from)} — ${next.title || 'новые раскладки'}.` : cur.to ? ` ${L.next_note || ''}` : '';
    return { tone: 'info', set: cur, text: `${cur.title || 'Раскладки'}${cur.to ? ` действуют до ${ru(cur.to)}` : ''}.${tail}`.trim() };
  }
  const last = sets.filter((s) => s.to && s.to < today).pop();
  // дата «по» — формальная: пока не нажата кнопка «Выключить после даты», раскладки продолжают действовать
  if (last && last.after_end !== 'off') return { tone: 'info', set: last, text: `${last.title || 'Раскладки'}: срок по документу — до ${ru(last.to)}; раскладки остаются включёнными, пока не загружены новые.` };
  if (last) return { tone: 'warn', set: last, text: `${last.title || 'Раскладки'} действовали до ${ru(last.to)}. Новые раскладки ещё не загружены — данные показаны справочно.` };
  return null;
}
