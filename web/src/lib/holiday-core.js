// Праздничные темы: общая логика для сайта и воркера (воркер импортирует этот файл для проверки конфликтов).
// Хранение: settings.holidays = { themes:[…], override:null|{mode:'base'|'theme', id?, until?} }.
// Время начала/окончания — местное время Екатеринбурга 'YYYY-MM-DDTHH:mm' (UTC+5, без перехода на летнее время).

export const TZ_OFFSET = '+05:00';
export const SCOPES = { all: 'Весь сайт', metro: 'Метрополитен', football: 'Футбол (Арена)', login: 'Только страница входа' };

/** Готовые наборы. palette: accent — акцент, header — шапка, bg — фон, text — текст, btn/btnText — кнопки, glow — свет вокруг активной плитки.
 *  metro/football — вариации общей темы для разделов. */
export const PRESETS = {
  newyear: { name: 'Новый год', palette: { accent: '#1f8a5b', header: '#0f2a5c', bg: '#eef3fb', text: '#14213d', btn: '#1f8a5b', btnText: '#ffffff', glow: '#ffd27a' },
    metro: { accent: '#2a6fdb' }, football: { accent: '#d4a017' }, snow: true, period: ['12-20T00:00', '01-10T23:59'] },
  halloween: { name: 'Хэллоуин', palette: { accent: '#7b3fe4', header: '#2b2b33', bg: '#f4f1f8', text: '#1f1b24', btn: '#e88a1a', btnText: '#1f1b24', glow: '#ffb347' },
    metro: { accent: '#6a35c9' }, football: { accent: '#e88a1a' }, period: ['10-25T00:00', '11-01T23:59'] },
  feb23: { name: '23 февраля', palette: { accent: '#b0793b', header: '#13284d', bg: '#eef1f6', text: '#15233f', btn: '#1d3c78', btnText: '#ffffff', glow: '#d9a35b' },
    metro: { accent: '#1d3c78' }, football: { accent: '#b0793b' }, period: ['02-21T00:00', '02-24T23:59'] },
  mar8: { name: '8 Марта', palette: { accent: '#9b59b6', header: '#7d4a9e', bg: '#fdf7fb', text: '#3a2340', btn: '#9b59b6', btnText: '#ffffff', glow: '#f3c6e3' },
    metro: { accent: '#8e44ad' }, football: { accent: '#c06ab0' }, period: ['03-06T00:00', '03-09T23:59'] },
  victory: { name: 'День Победы', palette: { accent: '#b3261e', header: '#2f2f2f', bg: '#f6f4f1', text: '#222222', btn: '#b3261e', btnText: '#ffffff', glow: '#f2a541' },
    metro: { accent: '#b3261e' }, football: { accent: '#c97a1a' }, date: '9 мая', period: ['05-07T00:00', '05-10T23:59'] },
  russia: { name: 'День России', palette: { accent: '#1c57b5', header: '#1c3f8a', bg: '#f7f9fc', text: '#1a2440', btn: '#1c57b5', btnText: '#ffffff', glow: '#e53935' },
    metro: { accent: '#1c57b5' }, football: { accent: '#d32f2f' }, period: ['06-11T00:00', '06-13T23:59'] },
  ekb: { name: 'День города Екатеринбурга', palette: { accent: '#0b7a75', header: '#16405b', bg: '#f1f7f8', text: '#13303f', btn: '#0b7a75', btnText: '#ffffff', glow: '#7fd1c7' },
    metro: { accent: '#16405b' }, football: { accent: '#0b7a75' }, period: ['08-15T00:00', '08-19T23:59'] },
  custom: { name: 'Свой набор', palette: { accent: '#2f6fed', header: '#1d2b4f', bg: '#f5f7fb', text: '#1b2233', btn: '#2f6fed', btnText: '#ffffff', glow: '#9ec1ff' } },
};

export const toMs = (local) => (local ? Date.parse(`${local.length === 16 ? local + ':00' : local}${TZ_OFFSET}`) : NaN);
/** Местное время Екатеринбурга для показа/полей ввода */
export function ekbLocal(ms = Date.now()) { return new Date(ms + 5 * 3600e3).toISOString().slice(0, 16); }
export const fmtEkb = (local) => (local ? `${local.slice(8, 10)}.${local.slice(5, 7)}.${local.slice(0, 4)} ${local.slice(11, 16)}` : '—');

/** Ближайший период готового набора, начиная с текущего года */
export function defaultPeriod(preset, now = Date.now()) {
  const p = PRESETS[preset]?.period; if (!p) return [null, null];
  let y = Number(ekbLocal(now).slice(0, 4));
  for (let k = 0; k < 2; k++, y++) {
    const s = `${y}-${p[0]}`, e = `${p[1] < p[0] ? y + 1 : y}-${p[1]}`;
    if (toMs(e) > now) return [s, e];
  }
  return [null, null];
}

const scopesOverlap = (a, b) => a === b || a === 'all' || b === 'all';

/** Список конфликтов: пересекающиеся периоды для одной области при одинаковом приоритете. */
export function findConflicts(h) {
  const t = (h?.themes || []).filter((x) => x.enabled && x.start && x.end);
  const out = [];
  for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) {
    const a = t[i], b = t[j];
    if (!scopesOverlap(a.scope || 'all', b.scope || 'all')) continue;
    if (toMs(a.start) < toMs(b.end) && toMs(b.start) < toMs(a.end) && Number(a.priority || 0) === Number(b.priority || 0)) out.push([a, b]);
  }
  return out;
}

export function validateHolidays(h) {
  for (const x of h?.themes || []) {
    if (!x.id || !x.name) return 'У темы нет названия';
    if (x.start && x.end && !(toMs(x.start) < toMs(x.end))) return `«${x.name}»: окончание должно быть позже начала`;
    if (x.scope && !SCOPES[x.scope]) return `«${x.name}»: неизвестная область`;
  }
  const c = findConflicts(h);
  if (c.length) return 'Пересекаются периоды: ' + c.map(([a, b]) => `«${a.name}» и «${b.name}»`).join('; ') + '. Измените даты или задайте разный приоритет.';
  return null;
}

/** Активная тема для области страницы (login | metro | football | other) в момент now. */
export function activeHoliday(h, area, now = Date.now()) {
  if (!h) return null;
  const themes = h.themes || [];
  const ov = h.override;
  const ovValid = ov && (!ov.until || Date.parse(ov.until) > now);
  if (ovValid && ov.mode === 'base') return null;
  const fits = (x) => { const s = x.scope || 'all'; return s === 'all' || s === area; };
  if (ovValid && ov.mode === 'theme') { const x = themes.find((t) => t.id === ov.id); if (x && fits(x)) return x; if (x) return null; }
  const live = themes.filter((x) => x.enabled && fits(x) && toMs(x.start) <= now && now < toMs(x.end));
  live.sort((a, b) => Number(b.priority || 0) - Number(a.priority || 0) || toMs(b.start) - toMs(a.start));
  return live[0] || null;
}

/** Для панели владельца: что активно сейчас (на всём сайте) и что включится следующим. */
export function holidayStatus(h, now = Date.now()) {
  const current = activeHoliday(h, 'other', now) || ['metro', 'football', 'login'].map((a) => activeHoliday(h, a, now)).find(Boolean) || null;
  const next = (h?.themes || []).filter((x) => x.enabled && toMs(x.start) > now).sort((a, b) => toMs(a.start) - toMs(b.start))[0] || null;
  const ov = h?.override && (!h.override.until || Date.parse(h.override.until) > now) ? h.override : null;
  return { current, next, override: ov };
}

export function themeStatus(h, x, now = Date.now()) {
  const ov = h?.override && (!h.override.until || Date.parse(h.override.until) > now) ? h.override : null;
  if (ov?.mode === 'theme' && ov.id === x.id) return { code: 'live', text: 'Применена вручную' };
  if (!x.enabled) return { code: 'off', text: 'Выключена' };
  if (!x.start || !x.end) return { code: 'off', text: 'Даты не заданы' };
  if (toMs(x.end) <= now) return { code: 'past', text: 'Период прошёл' };
  if (toMs(x.start) <= now) return ov?.mode === 'base' ? { code: 'paused', text: 'Показ остановлен' } : { code: 'live', text: 'Активна сейчас' };
  return { code: 'planned', text: `С ${fmtEkb(x.start)}` };
}

/** Область страницы по маршруту */
export function areaOf(path, authed) {
  if (!authed || path === '/login' || path.startsWith('/forgot') || path.startsWith('/reset')) return 'login';
  if (path.startsWith('/metro') || path.startsWith('/admin/metro')) return 'metro';
  if (path.startsWith('/football') || path.startsWith('/admin/football')) return 'football';
  return 'other';
}
/** Насыщенность декора: заметнее на входе и главных экранах, спокойнее в библиотеке, тестах и администрировании */
export function decoLevel(path, authed) {
  if (!authed || path === '/login' || path === '/' || path === '/metro' || path === '/football') return 'strong';
  if (path.startsWith('/attempt') || path.startsWith('/holiday-demo')) return 'test';
  return 'calm';
}
