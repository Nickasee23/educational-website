// Команды матча: разбор «кто с кем», нормализация названий и нечёткое сопоставление с таблицей лиги.
// Общий модуль для сайта и воркера (воркер импортирует его напрямую).
export const HOME_TEAM = 'Урал';
const TRANSLIT = { 'ural yekaterinburg': 'урал', 'ural': 'урал', 'shinnik yaroslavl': 'шинник', 'shinnik': 'шинник' };

/** «ФК "Урал"» → «урал»: регистр, ё/е, кавычки, ФК/FC/ПФК, лишние пробелы и знаки */
export function normTeam(s) {
  let x = String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[«»"'„“”`]/g, ' ')
    .replace(/(^|\s)(пфк|фк|fc|fk|фнл|футбольный клуб)(?=\s|$)/g, ' ').replace(/[^a-zа-я0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
  return TRANSLIT[x] || x;
}
const isHome = (s) => normTeam(s) === normTeam(HOME_TEAM) || /^урал( |$)/.test(normTeam(s));

/** Разбор «Урал, Шинник» / «Урал — Шинник» / «Урал vs Шинник» / «Урал : Шинник» / «Домашний матч ФК "Урал" - ФК "Шинник"» → [хозяева, гости] */
export function splitTeams(text) {
  const t = String(text || '').replace(/^(домашний|выездной|гостевой)?\s*матч\s*/i, '').trim();
  const parts = t.split(/\s*(?:,|;|\s[—–-]\s|\s+vs\.?\s+|\s+против\s+|\s:\s|\s-\s|—|–)\s*/i).map((x) => x.trim()).filter(Boolean);
  return parts.length >= 2 ? [parts[0], parts[1]] : [parts[0] || '', ''];
}

/** Хозяева/гости/соперник матча: явные поля meta → поле «Команды» → название */
export function matchTeams(m) {
  const meta = m?.meta || {};
  let [h, a] = splitTeams(m?.teams);
  if (!a) [h, a] = splitTeams(m?.title);
  const home = meta.home || h || '', away = meta.away || a || '';
  const opponent = meta.opponent || (isHome(home) ? away : isHome(away) ? home : away) || '';
  return { home: clean(home), away: clean(away), opponent: clean(opponent), uralHome: meta.home ? isHome(meta.home) : !isHome(away) || isHome(home) };
}
const clean = (s) => String(s || '').replace(/[«»"„“”]/g, '').replace(/(^|\s)(ПФК|ФК|FC)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();

function lev(a, b) {
  if (a === b) return 0; if (!a.length) return b.length; if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[b.length];
}
/** Поиск команды в списке строк таблицы: алиас владельца → точное → начало/вхождение → опечатка (≤2 знака). → { row, how } | null */
export function findTeam(name, rows, aliases = {}) {
  if (!name || !rows?.length) return null;
  const alias = Object.entries(aliases || {}).find(([k]) => normTeam(k) === normTeam(name));
  const n = normTeam(alias ? alias[1] : name);
  if (!n) return null;
  const R = rows.map((r) => ({ r, k: normTeam(r.team) }));
  let x = R.find((y) => y.k === n); if (x) return { row: x.r, how: alias ? 'alias' : 'exact' };
  x = R.find((y) => y.k.split(' ')[0] === n.split(' ')[0] && n.split(' ')[0].length >= 4); if (x) return { row: x.r, how: 'word' };
  x = R.find((y) => n.length >= 4 && (y.k.includes(n) || n.includes(y.k))); if (x) return { row: x.r, how: 'part' };
  const best = R.map((y) => ({ ...y, d: lev(y.k, n) })).sort((p, q) => p.d - q.d)[0];
  if (best && best.d <= (n.length >= 7 ? 2 : 1)) return { row: best.r, how: 'typo' };
  return null;
}
