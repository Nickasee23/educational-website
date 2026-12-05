// Нормы рабочего времени по производственному календарю: получение с источника, проверка, версии в D1 (work_calendars).
// Расчёт норм — общий модуль web/src/lib/normcal.js (тот же, что в тестах). Сбой источника не ломает расчёт:
// отдаётся последняя подтверждённая версия года, иначе — понятный статус «норма ещё не получена».
import { normsFromXmlcalendar, NORM_SOURCE, NORM_PAGE, checkPublished } from '../../web/src/lib/normcal.js';

const sha = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
const nowIso = () => new Date().toISOString();
const latest = (env, y, status) => env.DB.prepare(`SELECT * FROM work_calendars WHERE year=? ${status ? 'AND status=?' : ''} ORDER BY version DESC LIMIT 1`).bind(...(status ? [y, status] : [y])).first();
const out = (row, extra = {}) => ({ year: row.year, version: row.version, status: row.status, source: row.source, page: NORM_PAGE, fetched_at: row.fetched_at, ...JSON.parse(row.data), ...extra });

/** Получить с источника, проверить и сохранить новую версию (если данные изменились). Возвращает { ok, row?, error? } */
export async function refreshYear(env, y) {
  let json;
  try {
    const r = await fetch(NORM_SOURCE(y), { signal: AbortSignal.timeout(8000), cf: { cacheTtl: 3600 } });
    if (!r.ok) return { ok: false, error: `Источник ответил ${r.status}` };
    json = await r.json();
  } catch (e) { return { ok: false, error: 'Источник недоступен' }; }
  let n; try { n = normsFromXmlcalendar(json, y); } catch (e) { return { ok: false, error: e.message }; }
  const pub = checkPublished(n);
  const data = JSON.stringify({ months: n.months, quarters: n.quarters, year_total: n.year_total, nonworking_days: n.nonworking_days, short_days: n.short_days, published_check: pub });
  const sum = await sha(data);
  const last = await latest(env, y);
  if (last && last.checksum === sum) { await env.DB.prepare('UPDATE work_calendars SET fetched_at=? WHERE year=? AND version=?').bind(nowIso(), y, last.version).run(); return { ok: true, row: { ...last, fetched_at: nowIso() }, unchanged: true }; }
  // расхождение с опубликованными итогами — версия только черновая (расчёт продолжает использовать подтверждённую)
  const status = pub.checked && !pub.ok ? 'draft' : 'confirmed';
  const version = (last?.version || 0) + 1;
  await env.DB.prepare('INSERT INTO work_calendars (year, version, data, source, fetched_at, status, checksum) VALUES (?,?,?,?,?,?,?)').bind(y, version, data, NORM_SOURCE(y), nowIso(), status, sum).run();
  return { ok: true, row: { year: y, version, data, source: NORM_SOURCE(y), fetched_at: nowIso(), status, checksum: sum } };
}

/** Нормы года для расчёта. refresh — принудительная проверка источника (редактор). */
export async function workCalendar(c, y, { refresh = false } = {}) {
  const env = c.env;
  let conf = await latest(env, y, 'confirmed');
  let note = null;
  if (!conf || refresh) {
    const r = await refreshYear(env, y);
    if (!r.ok) note = r.error;
    conf = await latest(env, y, 'confirmed');
  }
  const draft = await latest(env, y, 'draft');
  if (!conf) return { year: y, status: 'missing', message: 'Официальная норма за выбранный год ещё не получена', error: note, page: NORM_PAGE, draft: draft && draft.version > 0 ? out(draft) : null };
  return out(conf, { draft_newer: !!(draft && draft.version > conf.version), refresh_error: note });
}

/** Плановая проверка (раз в сутки из cron): текущий и следующий год */
export async function cronWorkCalendars(env) {
  const y = new Date().getUTCFullYear();
  for (const yy of [y, y + 1]) { try { await refreshYear(env, yy); } catch (e) { console.error('workcal', yy, String(e?.message || e)); } }
}
