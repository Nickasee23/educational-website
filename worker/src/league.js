// Таблица лиги с открытых страниц Sports.ru (публичный HTML; ключ не нужен). Разбор в воркере, проверка структуры.
// При неверной вёрстке (не то число команд/колонок, не сходятся очки) — ошибка с причиной; вызывающий откатывается на ручную таблицу.
export const LEAGUES = {
  '1liga': { title: 'Лига PARI (Первая лига)', teams: 18, url: 'https://www.sports.ru/football/tournament/1liga/table/' },
  rfpl: { title: 'Мир РПЛ (Премьер-лига)', teams: 16, url: 'https://www.sports.ru/football/tournament/rfpl/table/' },
  '2liga-a-gold': { title: 'Вторая лига А (золото)', teams: 0, url: 'https://www.sports.ru/football/tournament/2liga-a-gold/table/' },
};
const COLS = { 'М': 'played', 'И': 'played', 'В': 'win', 'Н': 'draw', 'П': 'loss', 'Заб': 'gf', 'ЗМ': 'gf', 'Проп': 'ga', 'ПМ': 'ga', 'РМ': 'gd', 'О': 'points' };
const strip = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&#\d+;|&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();

/** HTML страницы таблицы → { rows, season } или throw Error(причина) */
export function parseSportsRuTable(html, expected = 0) {
  const i = html.search(/<table[^>]*class="[^"]*stat-table/);
  if (i < 0) throw new Error('на странице не найдена таблица (изменилась вёрстка?)');
  const j = html.indexOf('</table>', i);
  const t = html.slice(i, j);
  const title = (t.match(/title="([^"]+)"/) || [])[1] || '';
  // сезон: из заголовка таблицы, иначе самый поздний «ГГГГ/ГГГГ» на странице (в выпадающем списке есть и прошлые)
  const season = (title.match(/(\d{4}\/\d{4})/) || [])[1] || ([...html.matchAll(/(20\d\d)\/(20\d\d)/g)].map((m) => m[0]).sort().pop() || null);
  const trs = [...t.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => strip(c[1])));
  if (trs.length < 2) throw new Error('таблица пустая');
  const head = trs[0];
  const idx = {}; head.forEach((h, k) => { if (COLS[h] && idx[COLS[h]] == null) idx[COLS[h]] = k; });
  const need = ['played', 'win', 'draw', 'loss', 'gf', 'ga', 'points'];
  const miss = need.filter((k) => idx[k] == null);
  if (miss.length) throw new Error(`нет колонок: ${miss.join(', ')} (заголовок: ${head.filter(Boolean).join(' ')})`);
  const nameIdx = head.findIndex((h) => /команда/i.test(h)); const ni = nameIdx >= 0 ? nameIdx : 1;
  const rows = trs.slice(1).filter((r) => /^\d+$/.test(r[0] || '')).map((r) => {
    const n = (k) => Number(String(r[idx[k]] || '').replace('+', ''));
    return { rank: Number(r[0]), team: r[ni], id: null, played: n('played'), win: n('win'), draw: n('draw'), loss: n('loss'), gf: n('gf'), ga: n('ga'), gd: n('gf') - n('ga'), points: n('points'), form: '' };
  });
  if (expected && rows.length !== expected) throw new Error(`ожидалось ${expected} команд, распознано ${rows.length}`);
  if (rows.length < 4) throw new Error(`распознано слишком мало команд: ${rows.length}`);
  const bad = rows.filter((r) => !r.team || [r.played, r.win, r.draw, r.loss, r.points].some((x) => !Number.isFinite(x)) || r.win + r.draw + r.loss !== r.played || r.win * 3 + r.draw !== r.points);
  if (bad.length > 1) throw new Error(`не сходятся числа у ${bad.length} команд (И≠В+Н+П или О≠3В+Н) — вёрстка изменилась?`);
  return { rows, season };
}

export async function fetchSportsRu(slug) {
  const L = LEAGUES[slug] || { url: `https://www.sports.ru/football/tournament/${encodeURIComponent(slug)}/table/`, teams: 0 };
  const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(L.url, { headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36', Accept: 'text/html', 'Accept-Language': 'ru-RU,ru' }, signal: ctrl.signal, cf: { cacheTtl: 1800, cacheEverything: true } });
    if (!r.ok) throw new Error(`Sports.ru ответил ${r.status}`);
    const html = await r.text();
    return parseSportsRuTable(html, L.teams);
  } finally { clearTimeout(tm); }
}

/** Таблица, скопированная со страницы (текст из буфера): строки «место  клуб  числа…». Берутся последние числа строки:
 *  7 чисел — М В Н П Заб Проп О (Первая лига), 8 — И В Н П ЗМ ПМ РМ О (РПЛ). Также «место;клуб;И;В;Н;П;забито;пропущено;очки». */
export function parsePastedTable(text) {
  const out = [], skipped = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.replace(/\u00a0/g, ' ').trim();
    if (!line) continue;
    const toks = line.split(/\t|;|\s{2,}|\s+(?=[+-]?\d+(?:\s|$))/).map((x) => x.trim()).filter(Boolean);
    if (!/^\d{1,2}\.?$/.test(toks[0] || '')) { skipped.push(line); continue; }
    const nums = [];
    let k = toks.length - 1;
    while (k > 0 && /^[+-]?\d+$/.test(toks[k])) { nums.unshift(Number(toks[k])); k--; }
    const team = toks.slice(1, k + 1).filter((x) => !/^[ВНПWDL]{1,5}$/.test(x)).join(' ').trim();
    let v = null;
    if (nums.length === 8) v = [nums[0], nums[1], nums[2], nums[3], nums[4], nums[5], nums[7]];
    else if (nums.length === 7) v = nums;
    if (!team || !v) { skipped.push(line); continue; }
    out.push({ rank: Number(toks[0].replace('.', '')), team, id: null, played: v[0], win: v[1], draw: v[2], loss: v[3], gf: v[4], ga: v[5], gd: v[4] - v[5], points: v[6], form: '' });
  }
  return { rows: out, skipped };
}
