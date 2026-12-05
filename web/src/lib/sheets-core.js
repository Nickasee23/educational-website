// Ведомости путей и «баранки» (ТЗ стр. 7). Чистые функции: проверка строк и определение снятых/добавленных рейсов.
export const normY = (y) => String(y ?? '').trim().replace(',', '.').replace(/_/g, '.');
/** Проверка строк ведомости: пропуски, сомнительное время, конфликт исполнителей (один исполнитель на рейс) */
export function checkRows(rows = []) {
  const issues = [], seen = new Map();
  rows.forEach((r, i) => {
    const n = i + 1;
    if (!r.time) issues.push({ i, text: `Строка ${n}: не указано время` });
    else if (!/^([01]?\d|2[0-3])[:.][0-5]\d$/.test(String(r.time).trim())) issues.push({ i, text: `Строка ${n}: сомнительное время «${r.time}»` });
    if (!r.route) issues.push({ i, text: `Строка ${n}: не указан маршрут/рейс` });
    if (!r.plan) issues.push({ i, text: `Строка ${n}: не указана исходная явка` });
    const key = `${String(r.route || '').trim()}|${String(r.time || '').trim().replace('.', ':')}`;
    if (r.route && r.time) { if (seen.has(key)) { const j = seen.get(key); const a = normY(rows[j].actual || rows[j].plan), b = normY(r.actual || r.plan); if (a !== b) issues.push({ i, text: `Строка ${n}: рейс ${r.route} ${r.time} уже назначен явке ${a} (строка ${j + 1}) — требует сверки` }); } else seen.set(key, i); }
  });
  return issues;
}
/** «Баранки» для явки: снятые с неё (едет другая) и добавленные ей рейсы по опубликованным ведомостям */
export function baranki(sheets, code, dayType) {
  const c = normY(code), removed = [], added = [];
  for (const s of sheets) {
    if (dayType && s.day_type && s.day_type !== dayType) continue;
    for (const r of s.rows || []) {
      const p = normY(r.plan), a = normY(r.actual);
      if (!a || a === p) continue;
      const ref = { sheet: s.title, sheet_id: s.id, track: s.track, route: r.route, time: r.time, trip: r.trip, note: r.note, conflict: !!r.conflict };
      if (p === c) removed.push({ ...ref, by: a });
      if (a === c) added.push({ ...ref, from: p });
    }
  }
  return { removed, added };
}
