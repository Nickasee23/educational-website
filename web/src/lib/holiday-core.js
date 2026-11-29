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
  // ===== t22: 14 дополнительных тем (pdf4 п.12). rule — плавающая дата; span — дней до/после даты =====
  metroday: { name: 'День работника метрополитена', palette: { accent: '#d52b1e', header: '#1b2a4a', bg: '#f3f5f9', text: '#18223a', btn: '#d52b1e', btnText: '#ffffff', glow: '#ffd27a' },
    metro: { accent: '#d52b1e' }, football: { accent: '#d52b1e' }, group: 'Город, профессии и спорт', period: ['05-14T00:00', '05-16T23:59'] },
  transport: { name: 'День работника городского транспорта', palette: { accent: '#e07b00', header: '#1e3a5f', bg: '#f4f7fa', text: '#1a2638', btn: '#1f7a4d', btnText: '#ffffff', glow: '#ffc35a' },
    metro: { accent: '#d52b1e' }, football: { accent: '#e07b00' }, group: 'Город, профессии и спорт', rule: { month: 10, weekday: 0, n: 3 }, span: [1, 0], note: 'третье воскресенье октября' },
  volunteer: { name: 'День волонтёра', palette: { accent: '#e2001a', header: '#14213d', bg: '#f6f7fb', text: '#14213d', btn: '#e2001a', btnText: '#ffffff', glow: '#ffb703' },
    metro: { accent: '#2a6fdb' }, football: { accent: '#e2001a' }, group: 'Город, профессии и спорт', period: ['12-04T00:00', '12-06T23:59'], note: 'цвета EVS TEAM можно заменить в палитре, фото команды — в «Декоративных изображениях»' },
  footballday: { name: 'Всемирный день футбола', palette: { accent: '#1f8a3b', header: '#0f2f1d', bg: '#f1f7f2', text: '#13261a', btn: '#1f8a3b', btnText: '#ffffff', glow: '#e9ff70' },
    metro: { accent: '#1f8a3b' }, football: { accent: '#1f8a3b' }, group: 'Город, профессии и спорт', period: ['05-24T00:00', '05-26T23:59'] },
  independence: { name: 'День независимости', palette: { accent: '#0b5cad', header: '#12335c', bg: '#f5f8fc', text: '#14243d', btn: '#0b5cad', btnText: '#ffffff', glow: '#ffd166' },
    metro: { accent: '#0b5cad' }, football: { accent: '#0b5cad' }, group: 'Государственные и календарные', configurable: true, note: 'перед включением задайте страну, название и дату' },
  may1: { name: '1 Мая', palette: { accent: '#3f9a3a', header: '#2f6b33', bg: '#f6fbf2', text: '#1d3320', btn: '#3f9a3a', btnText: '#ffffff', glow: '#ffe066' },
    metro: { accent: '#3f9a3a' }, football: { accent: '#3f9a3a' }, group: 'Государственные и календарные', period: ['04-30T00:00', '05-02T23:59'] },
  jun1: { name: '1 Июня — День защиты детей', palette: { accent: '#ef6c00', header: '#2b59c3', bg: '#fffaf2', text: '#22304d', btn: '#ef6c00', btnText: '#ffffff', glow: '#ffd54f' },
    metro: { accent: '#2b59c3' }, football: { accent: '#ef6c00' }, group: 'Государственные и календарные', period: ['05-31T00:00', '06-02T23:59'] },
  birthday: { name: 'День рождения', palette: { accent: '#e8590c', header: '#5f3dc4', bg: '#fff8f3', text: '#2d1f3d', btn: '#e8590c', btnText: '#ffffff', glow: '#ffd43b' },
    metro: { accent: '#e8590c' }, football: { accent: '#e8590c' }, group: 'Семейные и личные', birthday: true, note: 'общий день рождения центра или личный показ пользователю по дате в профиле' },
  fatherday: { name: 'День отца', palette: { accent: '#d9822b', header: '#0d2b5e', bg: '#f2f5fa', text: '#132341', btn: '#123f8c', btnText: '#ffffff', glow: '#ffbf69' },
    metro: { accent: '#123f8c' }, football: { accent: '#d9822b' }, group: 'Семейные и личные', rule: { month: 10, weekday: 0, n: 3 }, span: [1, 0], priority: 1, note: 'третье воскресенье октября — совпадает с Днём транспорта, приоритет выше' },
  motherday: { name: 'День матери', palette: { accent: '#c2577a', header: '#8a4a6b', bg: '#fdf6f8', text: '#3b2230', btn: '#c2577a', btnText: '#ffffff', glow: '#f9c6d5' },
    metro: { accent: '#b0466a' }, football: { accent: '#c2577a' }, group: 'Семейные и личные', rule: { month: 11, weekday: 0, n: -1 }, span: [1, 0], note: 'последнее воскресенье ноября' },
  elderly: { name: 'День пожилых людей', palette: { accent: '#b5651d', header: '#5a3e2b', bg: '#fbf6ef', text: '#2e2218', btn: '#a0522d', btnText: '#ffffff', glow: '#f4a259' },
    metro: { accent: '#a0522d' }, football: { accent: '#b5651d' }, group: 'Семейные и личные', period: ['09-30T00:00', '10-02T23:59'], large: true },
  easter: { name: 'Пасха', palette: { accent: '#d4a017', header: '#6d8f5a', bg: '#fbfaf3', text: '#2b2a1e', btn: '#7aa05f', btnText: '#ffffff', glow: '#ffe8a3' },
    metro: { accent: '#7aa05f' }, football: { accent: '#d4a017' }, group: 'Пасха и Рождество', easter: true, span: [1, 0], note: 'дата рассчитывается (православная/западная) — проверьте или задайте вручную на год' },
  christmas: { name: 'Рождество', palette: { accent: '#e9b949', header: '#0b1d3f', bg: '#eef2f9', text: '#101d38', btn: '#1b3a73', btnText: '#ffffff', glow: '#ffd77a' },
    metro: { accent: '#1b3a73' }, football: { accent: '#e9b949' }, group: 'Пасха и Рождество', period: ['01-06T00:00', '01-08T23:59'], priority: 1, note: 'пересекается с Новым годом — приоритет выше' },
  custom: { name: 'Свой набор', palette: { accent: '#2f6fed', header: '#1d2b4f', bg: '#f5f7fb', text: '#1b2233', btn: '#2f6fed', btnText: '#ffffff', glow: '#9ec1ff' } },
};

export const toMs = (local) => (local ? Date.parse(`${local.length === 16 ? local + ':00' : local}${TZ_OFFSET}`) : NaN);
/** Местное время Екатеринбурга для показа/полей ввода */
export function ekbLocal(ms = Date.now()) { return new Date(ms + 5 * 3600e3).toISOString().slice(0, 16); }
export const fmtEkb = (local) => (local ? `${local.slice(8, 10)}.${local.slice(5, 7)}.${local.slice(0, 4)} ${local.slice(11, 16)}` : '—');

/** Пасха: православная (юлианская пасхалия + 13 дней, верно для 1900–2099) или западная (григорианская) — 'YYYY-MM-DD' */
export function easterDate(y, cal = 'orthodox') {
  if (cal === 'western') {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(Date.UTC(y, mo - 1, da)).toISOString().slice(0, 10);
  }
  const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  const mo = Math.floor((d + e + 114) / 31), da = ((d + e + 114) % 31) + 1;
  return new Date(Date.UTC(y, mo - 1, da) + 13 * 86400e3).toISOString().slice(0, 10);
}
/** n-й (n<0 — последний) день недели месяца */
export function nthWeekday(y, month, weekday, n) {
  if (n > 0) { const first = new Date(Date.UTC(y, month - 1, 1)).getUTCDay(); return new Date(Date.UTC(y, month - 1, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7)).toISOString().slice(0, 10); }
  const lastD = new Date(Date.UTC(y, month, 0)), last = lastD.getUTCDay();
  return new Date(lastD.getTime() - ((last - weekday + 7) % 7) * 86400e3).toISOString().slice(0, 10);
}
const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400e3).toISOString().slice(0, 10);
/** Дата праздника в году y: ручная дата на год (theme.dates[y]) → дата владельца (MM-DD) → правило/пасхалия. null — даты нет (нужно задать). */
export function presetDate(key, y, theme = {}) {
  const p = PRESETS[key] || {};
  if (theme.dates?.[y]) return theme.dates[y];
  if (theme.date_md) return `${y}-${theme.date_md}`;
  if (p.easter) return easterDate(y, theme.calendar || 'orthodox');
  if (p.rule) return nthWeekday(y, p.rule.month, p.rule.weekday, p.rule.n);
  return null;
}

/** Ближайший период готового набора, начиная с текущего года */
export function defaultPeriod(preset, now = Date.now(), theme = {}) {
  const pr = PRESETS[preset] || {};
  if (pr.rule || pr.easter || theme.date_md || theme.dates) {
    let y = Number(ekbLocal(now).slice(0, 4));
    const [b, a] = theme.span || pr.span || [1, 1];
    for (let k = 0; k < 2; k++, y++) {
      const d = presetDate(preset, y, theme); if (!d) return [null, null];
      const s = `${addDays(d, -b)}T00:00`, e = `${addDays(d, a)}T23:59`;
      if (toMs(e) > now) return [s, e];
    }
    return [null, null];
  }
  const p = pr.period; if (!p) return [null, null];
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
  const t = (h?.themes || []).filter((x) => x.enabled && x.start && x.end && !(x.preset === 'birthday' && x.mode === 'personal'));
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
    if (x.preset === 'independence' && x.enabled && !(x.country && x.title && (x.date_md || x.start))) return `«${x.name}»: перед включением расписания задайте страну, название и дату`;
    if (x.preset === 'birthday' && x.enabled && x.mode !== 'personal' && !x.start) return `«${x.name}»: задайте дату дня рождения центра`;
  }
  const c = findConflicts(h);
  if (c.length) return 'Пересекаются периоды: ' + c.map(([a, b]) => `«${a.name}» и «${b.name}»`).join('; ') + '. Измените даты или задайте разный приоритет.';
  return null;
}

/** Личный день рождения: тема в режиме personal показывается пользователю в день рождения из профиля (по Екатеринбургу) */
export function isBirthdayToday(birth, now = Date.now()) { return !!birth && /^\d{4}-\d{2}-\d{2}$/.test(birth) && birth.slice(5) === ekbLocal(now).slice(5, 10); }

/** Активная тема для области страницы (login | metro | football | other) в момент now. user — для личного дня рождения. */
export function activeHoliday(h, area, now = Date.now(), user = null) {
  if (!h) return null;
  const themes = h.themes || [];
  const ov = h.override;
  const ovValid = ov && (!ov.until || Date.parse(ov.until) > now);
  if (ovValid && ov.mode === 'base') return null;
  const fits = (x) => { const s = x.scope || 'all'; return s === 'all' || s === area; };
  if (ovValid && ov.mode === 'theme') { const x = themes.find((t) => t.id === ov.id); if (x && fits(x)) return x; if (x) return null; }
  const live = themes.filter((x) => x.enabled && fits(x) && (x.preset === 'birthday' && x.mode === 'personal' ? isBirthdayToday(user?.birth_date, now) : toMs(x.start) <= now && now < toMs(x.end)));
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
  if (x.preset === 'birthday' && x.mode === 'personal') return { code: 'live', text: 'Личный показ в день рождения' };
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
