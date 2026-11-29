// Футбол, ТЗ 29.11 (стр. 12–13, 23–27) и «Что добавить» (B4–B7): карточки матчей, погода к игре, прогноз, матчи для тимлидеров,
// постоянные позиции, карточка «Ваша команда», справочник позиции, лояльность, копия матча, готовность, «Моя смена», заметки.
import { Hono } from 'hono';
import { requireAuth, can } from './auth.js';
import { cached, bumpVersion } from './cache.js';
import { J, nowIso } from './util.js';
import { isFootballStaff } from './football.js';
import { edgeJson, weatherAt, forgetEdge } from './widgets.js';
import { LEAGUES, fetchSportsRu, parsePastedTable } from './league.js';
import { matchTeams, findTeam, normTeam } from '../../web/src/lib/teams.js';
import { saveSetting } from './admin.js';
import { predict, FORECAST_DEFAULT } from './forecast-core.js';

export const fbx = new Hono();
fbx.use('*', requireAuth());

const ARENA = { lat: 56.8325, lon: 60.5735 }; // «Екатеринбург Арена»
const LEAD = ['teamlead', 'supervisor', 'manager', 'admin'];
const setting = (c, key, def) => cached(c, 'set:' + key, async () => J((await c.env.DB.prepare('SELECT value FROM settings WHERE key=?').bind(key).first())?.value, def));
const isOrg = (u) => can(u, 'football.edit') || can(u, 'football.assign');
const today = () => nowIso().slice(0, 10);

/** Все назначения человека на матч + действующие постоянные позиции (fb_perm). replace на матч заменяет постоянную. */
async function myRoles(c, uid, matchId = null) {
  const [a, p] = await c.env.DB.batch([
    c.env.DB.prepare(`SELECT a.id, a.match_id, a.position_id, a.role, a.mode, a.starts_at, a.ends_at, a.contact, p.title position FROM assignments a JOIN positions p ON p.id=a.position_id WHERE a.user_id=?1 AND (?2 IS NULL OR a.match_id=?2)`).bind(uid, matchId),
    c.env.DB.prepare(`SELECT f.id, f.position_id, f.role, f.starts_on, f.ends_on, f.contact, p.title position FROM fb_perm f JOIN positions p ON p.id=f.position_id WHERE f.user_id=? AND f.starts_on<=? AND (f.ends_on IS NULL OR f.ends_on>=?)`).bind(uid, today(), today()),
  ]);
  return { asg: a.results, perm: p.results };
}
/** Позиции человека на конкретном матче: назначения на матч (replace — только они) или постоянные */
function positionsFor(roles, matchId) {
  const on = roles.asg.filter((a) => a.match_id === matchId);
  if (on.some((a) => a.mode === 'replace')) return on.map((a) => ({ position_id: a.position_id, role: a.role, position: a.position, src: 'match' }));
  const out = on.map((a) => ({ position_id: a.position_id, role: a.role, position: a.position, src: 'match' }));
  for (const p of roles.perm) if (!out.some((x) => x.position_id === p.position_id)) out.push({ position_id: p.position_id, role: p.role, position: p.position, src: 'perm' });
  return out;
}
const matchRow = (m) => ({ ...m, meta: J(m.meta, {}) });

// ===== A46 + A61: карточки матчей, «Материалы моей позиции» / «Все матчи» =====
fbx.get('/matches', async (c) => {
  const u = c.get('user');
  if (!u.sections.has('football')) return c.json({ mine: [], all: [] });
  const roles = await myRoles(c, u.id);
  const lead = isFootballStaff(u) || roles.asg.some((a) => LEAD.includes(a.role)) || roles.perm.some((p) => LEAD.includes(p.role));
  const { results } = await c.env.DB.prepare("SELECT id, title, teams, starts_at, venue, hero_media_id, is_sample, status, meta FROM matches WHERE status<>'draft' OR ?1 ORDER BY starts_at DESC LIMIT 400").bind(isOrg(u) ? 1 : 0).all();
  const ms = results.map(matchRow);
  // соперник распознан? (таблица лиги из кэша; при недоступности источника — только разбор названий)
  let tbl = { rows: [] }, cfg = {};
  try { cfg = await fcfg(c); tbl = await leagueTable(c, cfg); } catch {}
  for (const m of ms) { const o = opponentInfo(m, tbl, cfg); m.opp = { home: o.home, away: o.away, name: o.opponent, found: o.found, custom: o.custom, rank: o.row?.rank || null, how: o.how, uralHome: o.uralHome }; }
  const now = Date.now();
  const mine = ms.filter((m) => roles.asg.some((a) => a.match_id === m.id) || (roles.perm.length && Date.parse(m.starts_at) > now - 86400e3))
    .map((m) => ({ ...m, my: positionsFor(roles, m.id) }));
  // видимость списка ≠ права на материалы: тимлиды и руководители видят все матчи, материалы открываются по своим правам
  const all = lead ? ms.map((m) => ({ id: m.id, title: m.title, teams: m.teams, starts_at: m.starts_at, venue: m.venue, opp: m.opp, meta: { home: m.meta.home, away: m.meta.away, season: m.meta.season, tournament: m.meta.tournament, accent: m.meta.accent, home_color: m.meta.home_color, away_color: m.meta.away_color, home_logo: m.meta.home_logo, away_logo: m.meta.away_logo }, status: m.status, is_sample: m.is_sample })) : [];
  return c.json({ mine, all, lead, staff: isFootballStaff(u) });
});

/** Доступ к расширенной странице матча: сотрудник, назначение на матч или постоянная позиция */
async function access(c, matchId) {
  const u = c.get('user');
  const m = await c.env.DB.prepare('SELECT id, title, teams, starts_at, venue, hero_media_id, is_sample, status, meta FROM matches WHERE id=?').bind(matchId).first();
  if (!m) return { err: c.json({ error: 'Матч не найден' }, 404) };
  const match = matchRow(m);
  if (isFootballStaff(u)) return { match, staff: true, pos: [], u };
  const roles = await myRoles(c, u.id, matchId);
  const pos = positionsFor(roles, matchId);
  if (!pos.length) return { err: c.json({ error: 'Матч недоступен: нет назначения на этот матч' }, 403) };
  if (match.status === 'draft') return { err: c.json({ error: 'Матч ещё не опубликован' }, 403) };
  return { match, staff: false, pos, u, lead: pos.some((p) => LEAD.includes(p.role)) };
}

// ===== A48: погода ко времени игры и к сбору =====
fbx.get('/matches/:id/weather', async (c) => {
  const x = await access(c, Number(c.req.param('id'))); if (x.err) return x.err;
  const m = x.match.meta;
  if (m.weather_hidden) return c.json({ hidden: true });
  const lat = Number(m.lat) || ARENA.lat, lon = Number(m.lon) || ARENA.lon;
  const [game, gather] = await Promise.all([weatherAt(c, lat, lon, x.match.starts_at), m.gather_at ? weatherAt(c, lat, lon, m.gather_at) : null]);
  return c.json({ place: m.weather_place || x.match.venue || 'Екатеринбург Арена', game, gather, starts_at: x.match.starts_at, gather_at: m.gather_at || null, source: 'Open-Meteo' });
});

// ===== A50–A53: прогноз (TheSportsDB, бесплатный ключ 123; ограничения бесплатного уровня — в отчёте) =====
const TSDB = 'https://www.thesportsdb.com/api/v1/json/123/';
async function tsdb(path) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 7000);
  try { const r = await fetch(TSDB + path, { headers: { 'User-Agent': 'UchebnyCentr/1.0' }, signal: ctrl.signal }); if (!r.ok) throw new Error(`TheSportsDB ответил ${r.status}`); return await r.json(); } finally { clearTimeout(t); }
}
const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim();
const fcfg = async (c) => { const s = await setting(c, 'forecast', {}); return { team_id: '134439', league: '1liga', season: '', mode: 'auto', custom_teams: [], ...s, league: LEAGUES[s.league] || (s.league && !/^\d+$/.test(s.league)) ? s.league : '1liga', model: { ...FORECAST_DEFAULT, ...(s.model || {}), weights: { ...FORECAST_DEFAULT.weights, ...(s.model?.weights || {}) } } }; };
/** Ручная таблица владельца (если бесплатный источник отдаёт не всю): строки «место;клуб;И;В;Н;П;забито;пропущено;очки» */
export function parseManualTable(text) {
  const pasted = parsePastedTable(text).rows; if (pasted.length) return pasted;
  return String(text || '').split('\n').map((l) => l.split(/[;\t]/).map((x) => x.trim())).filter((r) => r.length >= 9 && /^\d+$/.test(r[0]))
    .map((r) => ({ rank: +r[0], team: r[1], id: null, played: +r[2], win: +r[3], draw: +r[4], loss: +r[5], gf: +r[6], ga: +r[7], gd: +r[6] - +r[7], points: +r[8], form: r[9] || '' }));
}
const statsFromRow = (r) => (r && r.played ? { season: { n: r.played, ppg: Math.round((r.points / r.played) * 100) / 100, gdpg: Math.round((r.gd / r.played) * 100) / 100, draws: r.draw }, last5: formStats(r.form), venue: null } : null);
function formStats(form) {
  const f = String(form || '').toUpperCase().replace(/[^WDL]/g, '').slice(0, 5);
  if (!f) return null;
  const pts = [...f].reduce((s, x) => s + (x === 'W' ? 3 : x === 'D' ? 1 : 0), 0);
  return { n: f.length, ppg: Math.round((pts / f.length) * 100) / 100, gdpg: 0, draws: [...f].filter((x) => x === 'D').length };
}
/** Таблица лиги: вручную (режим «вручную») → Sports.ru (кэш 6 ч, при ошибке пауза 5 мин) → ручная как запасная. */
async function leagueTable(c, cfg) {
  const manual = parseManualTable(cfg.manual_table);
  const man = (why) => ({ rows: manual, source: 'Таблица введена вручную', mode: 'manual', fetched_at: cfg.manual_updated_at || null, season: cfg.season || null, auto_error: why || null });
  if (cfg.mode === 'manual' && manual.length) return man(null);
  const L = LEAGUES[cfg.league];
  const r = await edgeJson(c, `sr:${cfg.league}`, 6 * 3600, () => fetchSportsRu(cfg.league));
  if (r.data?.rows?.length) return { rows: r.data.rows, source: `Sports.ru — ${L?.title || cfg.league}`, mode: 'auto', fetched_at: r.fetched_at, season: r.data.season, stale: !!r.stale, auto_error: r.stale ? r.error : null, url: L?.url };
  if (manual.length) return man(r.error || 'нет данных');
  return { rows: [], source: `Sports.ru — ${L?.title || cfg.league}`, mode: 'none', fetched_at: null, season: null, auto_error: r.error || 'нет данных', url: L?.url };
}
/** Распознавание соперника матча по таблице и алиасам владельца */
function opponentInfo(m, tbl, cfg) {
  const t = matchTeams(m);
  const f = t.opponent ? findTeam(t.opponent, tbl.rows, cfg.team_map) : null;
  return { ...t, found: !!f, how: f?.how || null, row: f?.row || null, custom: !f && (cfg.custom_teams || []).some((x) => normTeam(x) === normTeam(t.opponent)) };
}

async function forecastData(c, matchId) {
  const cfg = await fcfg(c);
  const m = matchRow(await c.env.DB.prepare('SELECT id, title, teams, starts_at, venue, meta FROM matches WHERE id=?').bind(matchId).first());
  const [tbl, lastUral] = await Promise.all([
    leagueTable(c, cfg),
    edgeJson(c, `tsdb:last:${cfg.team_id}`, 6 * 3600, async () => (await tsdb(`eventslast.php?id=${cfg.team_id}`)).results || []),
  ]);
  const rows = tbl.rows;
  const oi = opponentInfo(m, tbl, cfg);
  const oppName = oi.opponent;
  const ural = findTeam('Урал', rows, cfg.team_map)?.row || null;
  const opp = oi.row;
  const lastOpp = { data: [] };
  const mapLast = (list, tid) => (list || []).filter((e) => e.intHomeScore != null).slice(0, 5).map((e) => {
    const home = String(e.idHomeTeam) === String(tid) || (!e.idHomeTeam && /ural/i.test(e.strHomeTeam)), gf = +(home ? e.intHomeScore : e.intAwayScore), ga = +(home ? e.intAwayScore : e.intHomeScore);
    return { date: e.dateEvent, tournament: e.strLeague, opponent: home ? e.strAwayTeam : e.strHomeTeam, venue: home ? 'дом' : 'выезд', score: `${gf}:${ga}`, res: gf > ga ? 'В' : gf === ga ? 'Н' : 'П', extra: e.intHomeScoreExtra != null ? 'доп. время' : '' };
  });
  const uralHome = oi.uralHome;
  const sU = statsFromRow(ural), sO = statsFromRow(opp);
  const pr = sU && sO ? predict(uralHome ? sU : sO, uralHome ? sO : sU, cfg.model) : { outcome: 'nodata', text: 'Недостаточно данных для прогноза' };
  const label = { home: uralHome ? 'П1 — победа «Урала»' : 'П1 — победа хозяев', away: uralHome ? 'П2 — победа гостей' : 'П2 — победа «Урала»', draw: 'Х — ничья', none: 'Явного фаворита нет', nodata: 'Недостаточно данных' }[pr.outcome];
  const facts = [];
  if (ural && opp) {
    facts.push(`«Урал» — ${ural.rank}-е место, ${ural.points} очк. за ${ural.played} игр; соперник — ${opp.rank}-е место, ${opp.points} очк.`);
    facts.push(`Очки за игру: ${sU.season.ppg} против ${sO.season.ppg}; разница мячей за игру: ${sU.season.gdpg} против ${sO.season.gdpg}.`);
    if (ural.form || opp.form) facts.push(`Форма (последние 5): «Урал» ${ural.form || '—'}, соперник ${opp.form || '—'}.`);
  }
  return {
    match: { id: m.id, title: m.title, starts_at: m.starts_at, venue: m.venue, opponent: oppName, home: oi.home, away: oi.away, season: tbl.season || cfg.season, tournament: m.meta.tournament || LEAGUES[cfg.league]?.title || 'Первая лига' },
    table: { rows, source: tbl.source, mode: tbl.mode, url: tbl.url || null, fetched_at: tbl.fetched_at, stale: !!tbl.stale, source_error: tbl.auto_error || null, partial: false, highlight: [ural?.team, opp?.team].filter(Boolean) },
    last5: { ural: mapLast(lastUral.data, cfg.team_id), opponent: mapLast(lastOpp.data, opp?.id) },
    prediction: { ...pr, label, facts, weights: cfg.model.weights, threshold: cfg.model.threshold },
    synced_at: tbl.fetched_at, opponent_found: !!opp, opponent_how: oi.how,
  };
}
fbx.get('/matches/:id/forecast', async (c) => {
  const id = Number(c.req.param('id'));
  const x = await access(c, id); if (x.err) return x.err;
  const snap = await c.env.DB.prepare('SELECT data, taken_at FROM fb_forecast WHERE match_id=?').bind(id).first();
  const startMs = Date.parse(x.match.starts_at);
  // после начала игры показывается предматчевый снимок (если есть), чтобы прогноз не «подстраивался» под результат
  if (snap && Date.now() >= startMs) return c.json({ ...J(snap.data, {}), snapshot: true, taken_at: snap.taken_at });
  let d;
  try { d = await forecastData(c, id); } catch (e) { return c.json({ error: 'Источник статистики недоступен', detail: String(e.message || e), snapshot: !!snap, ...(snap ? J(snap.data, {}) : {}) }, snap ? 200 : 502); }
  // снимок фиксируется один раз в последние 24 часа до игры (1 запись на матч)
  if (!snap && startMs - Date.now() < 86400e3 && startMs > Date.now() && d.prediction.outcome !== 'nodata')
    await c.env.DB.prepare('INSERT OR IGNORE INTO fb_forecast (match_id, data, taken_at) VALUES (?,?,?)').bind(id, JSON.stringify(d), nowIso()).run();
  return c.json({ ...d, snapshot: false });
});
fbx.post('/forecast/refresh', async (c) => {
  if (!isOrg(c.get('user'))) return c.json({ error: 'Недостаточно прав' }, 403);
  const cfg = await fcfg(c);
  // «Обновить с сайта»: сброс кэша источника (память + KV) и немедленная загрузка
  await Promise.all([forgetEdge(c, `sr:${cfg.league}`), forgetEdge(c, `tsdb:last:${cfg.team_id}`)]);
  return c.json(await tableStatus(c, cfg));
});
/** Состояние таблицы для админки: источник, время, сезон, причина отката на ручную, распознанные строки */
async function tableStatus(c, cfg) {
  const t = await leagueTable(c, cfg);
  return { mode: t.mode, source: t.source, fetched_at: t.fetched_at, season: t.season, auto_error: t.auto_error, url: t.url || null, rows: t.rows, league: cfg.league, leagues: Object.entries(LEAGUES).map(([k, v]) => ({ id: k, title: v.title, teams: v.teams })) };
}
fbx.get('/forecast/status', async (c) => { if (!isOrg(c.get('user'))) return c.json({ error: 'Недостаточно прав' }, 403); return c.json(await tableStatus(c, await fcfg(c))); });
/** Предпросмотр вставленной таблицы (без сохранения) */
fbx.post('/forecast/parse', async (c) => { if (!isOrg(c.get('user'))) return c.json({ error: 'Недостаточно прав' }, 403); const b = await c.req.json(); return c.json(parsePastedTable(String(b.text || '').slice(0, 20000))); });
/** Команды для выпадающего списка: из таблицы лиги + свои команды владельца */
fbx.get('/teams', async (c) => {
  const cfg = await fcfg(c);
  const t = await leagueTable(c, cfg);
  const list = [...t.rows.map((r) => ({ name: r.team, rank: r.rank, src: 'table' })), ...(cfg.custom_teams || []).filter((x) => !t.rows.some((r) => normTeam(r.team) === normTeam(x))).map((x) => ({ name: x, src: 'custom' }))];
  return c.json({ items: list, source: t.source, mode: t.mode, auto_error: t.auto_error });
});
fbx.post('/teams', async (c) => {
  if (!isOrg(c.get('user'))) return c.json({ error: 'Недостаточно прав' }, 403);
  const name = String((await c.req.json()).name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!name) return c.json({ error: 'Введите название команды' }, 400);
  const cfg = await fcfg(c);
  const custom = [...new Set([...(cfg.custom_teams || []), name])];
  if (custom.length !== (cfg.custom_teams || []).length) { await saveSetting(c, 'forecast', { ...(await rawForecast(c)), custom_teams: custom }); await bumpVersion(c.env); }
  return c.json({ ok: true, name });
});
const rawForecast = async (c) => J((await c.env.DB.prepare("SELECT value FROM settings WHERE key='forecast'").first())?.value, {});
fbx.get('/forecast/settings', async (c) => { if (!isOrg(c.get('user'))) return c.json({ error: 'Недостаточно прав' }, 403); return c.json(await fcfg(c)); });
fbx.put('/forecast/settings', async (c) => {
  if (!isOrg(c.get('user'))) return c.json({ error: 'Недостаточно прав' }, 403);
  const b = await c.req.json();
  const prev = await rawForecast(c);
  const mt = String(b.manual_table ?? prev.manual_table ?? '').slice(0, 20000);
  const v = { team_id: String(b.team_id || '134439'), league: String(b.league || '1liga'), season: String(b.season || ''), mode: b.mode === 'manual' ? 'manual' : 'auto', cup: String(b.cup || ''), team_map: b.team_map || {}, custom_teams: Array.isArray(b.custom_teams) ? b.custom_teams.slice(0, 200) : prev.custom_teams || [], manual_table: mt, manual_updated_at: mt !== (prev.manual_table || '') ? nowIso() : prev.manual_updated_at || null, model: b.model || {} };
  await saveSetting(c, 'forecast', v);
  await bumpVersion(c.env); // настройки читаются через кэш версии контента
  return c.json({ ok: true });
});

// ===== A62/A63: шапка матча, позиции, «Ваша команда» =====
fbx.get('/matches/:id/team', async (c) => {
  const id = Number(c.req.param('id'));
  const x = await access(c, id); if (x.err) return x.err;
  const posIds = x.staff ? [] : x.pos.map((p) => p.position_id);
  const { results } = await c.env.DB.prepare(`SELECT a.position_id, a.role, a.contact, u.full_name, p.title position FROM assignments a JOIN users u ON u.id=a.user_id JOIN positions p ON p.id=a.position_id
    WHERE a.match_id=?1 AND a.role IN ('teamlead','supervisor','manager') AND (?2 = '[]' OR a.position_id IN (SELECT value FROM json_each(?2))) ORDER BY CASE a.role WHEN 'supervisor' THEN 0 WHEN 'teamlead' THEN 1 ELSE 2 END`).bind(id, JSON.stringify(posIds)).all();
  const { results: perm } = await c.env.DB.prepare(`SELECT f.position_id, f.role, f.contact, u.full_name, p.title position FROM fb_perm f JOIN users u ON u.id=f.user_id JOIN positions p ON p.id=f.position_id
    WHERE f.role IN ('teamlead','supervisor','manager') AND f.starts_on<=?2 AND (f.ends_on IS NULL OR f.ends_on>=?2) AND (?1 = '[]' OR f.position_id IN (SELECT value FROM json_each(?1)))`).bind(JSON.stringify(posIds), today()).all();
  const leaders = [...results, ...perm.filter((p) => !results.some((r) => r.full_name === p.full_name && r.position_id === p.position_id))];
  return c.json({ positions: x.pos, leaders: leaders.map((l) => ({ name: l.full_name, role: l.role, position: l.position, contact: l.contact || null })), empty_text: 'Контакт появится после назначения' });
});

// ===== A64/A65: постоянные позиции и назначения на матч =====
fbx.get('/admin/perm', async (c) => {
  if (!can(c.get('user'), 'football.assign')) return c.json({ error: 'Недостаточно прав' }, 403);
  const { results } = await c.env.DB.prepare('SELECT f.*, u.full_name, p.title position FROM fb_perm f JOIN users u ON u.id=f.user_id JOIN positions p ON p.id=f.position_id ORDER BY (f.ends_on IS NOT NULL AND f.ends_on < ?) , p.sort, u.full_name').bind(today()).all();
  return c.json({ items: results });
});
fbx.post('/admin/perm', async (c) => {
  const u = c.get('user');
  if (!can(u, 'football.assign')) return c.json({ error: 'Недостаточно прав' }, 403);
  const b = await c.req.json();
  if (!b.user_id || !b.position_id || !b.role) return c.json({ error: 'Нужны пользователь, роль и позиция' }, 400);
  if (b.kind === 'match') {
    // «На матч»: обычное назначение (add — дополняет постоянное, replace — заменяет на этом матче)
    if (!b.match_id) return c.json({ error: 'Выберите матч' }, 400);
    const m = await c.env.DB.prepare('SELECT starts_at FROM matches WHERE id=?').bind(Number(b.match_id)).first();
    const st = b.starts_at || new Date(Math.min(Date.now(), Date.parse(m.starts_at) - 7 * 86400e3)).toISOString(), en = b.ends_at || new Date(Date.parse(m.starts_at) + 86400e3).toISOString();
    await c.env.DB.prepare(`INSERT INTO assignments (user_id, match_id, position_id, role, starts_at, ends_at, mode, contact) VALUES (?,?,?,?,?,?,?,?)
      ON CONFLICT(user_id, match_id, position_id) DO UPDATE SET role=excluded.role, mode=excluded.mode, contact=excluded.contact, starts_at=excluded.starts_at, ends_at=excluded.ends_at`)
      .bind(Number(b.user_id), Number(b.match_id), Number(b.position_id), b.role, st, en, b.mode === 'replace' ? 'replace' : 'add', b.contact || null).run();
    return c.json({ ok: true });
  }
  await c.env.DB.prepare('INSERT INTO fb_perm (user_id, role, position_id, starts_on, ends_on, contact, created_by) VALUES (?,?,?,?,?,?,?)')
    .bind(Number(b.user_id), b.role, Number(b.position_id), b.starts_on || today(), b.ends_on || null, b.contact || null, u.id).run();
  return c.json({ ok: true });
});
fbx.put('/admin/perm/:id', async (c) => {
  if (!can(c.get('user'), 'football.assign')) return c.json({ error: 'Недостаточно прав' }, 403);
  const b = await c.req.json();
  // отзыв: дата окончания — доступ закрывается, история результатов остаётся у матчей
  await c.env.DB.prepare('UPDATE fb_perm SET ends_on=?, contact=?, role=? WHERE id=? AND (ends_on IS NOT ? OR contact IS NOT ? OR role IS NOT ?)').bind(b.ends_on || null, b.contact || null, b.role, Number(c.req.param('id')), b.ends_on || null, b.contact || null, b.role).run();
  return c.json({ ok: true });
});
fbx.delete('/admin/perm/:id', async (c) => {
  if (!can(c.get('user'), 'football.assign')) return c.json({ error: 'Недостаточно прав' }, 403);
  // снятие действует сразу: последний день — вчера (условие ends_on>=сегодня включительное)
  await c.env.DB.prepare("UPDATE fb_perm SET ends_on=date(?1,'-1 day') WHERE id=?2 AND (ends_on IS NULL OR ends_on >= ?1)").bind(today(), Number(c.req.param('id'))).run();
  return c.json({ ok: true, note: 'Постоянная позиция отозвана с сегодняшнего дня' });
});
/** «Применить постоянные» к матчу: создать назначения из действующих постоянных позиций (одним оператором) */
fbx.post('/admin/matches/:id/apply-perm', async (c) => {
  if (!can(c.get('user'), 'football.assign')) return c.json({ error: 'Недостаточно прав' }, 403);
  const id = Number(c.req.param('id'));
  const m = await c.env.DB.prepare('SELECT starts_at FROM matches WHERE id=?').bind(id).first();
  if (!m) return c.json({ error: 'Матч не найден' }, 404);
  const st = new Date(Math.min(Date.now(), Date.parse(m.starts_at) - 7 * 86400e3)).toISOString(), en = new Date(Date.parse(m.starts_at) + 86400e3).toISOString();
  const r = await c.env.DB.prepare(`INSERT OR IGNORE INTO assignments (user_id, match_id, position_id, role, starts_at, ends_at, mode, contact)
    SELECT f.user_id, ?1, f.position_id, f.role, ?2, ?3, 'add', f.contact FROM fb_perm f WHERE f.starts_on<=substr(?4,1,10) AND (f.ends_on IS NULL OR f.ends_on>=substr(?4,1,10))`).bind(id, st, en, m.starts_at).run();
  return c.json({ ok: true, added: r.meta?.changes || 0 });
});

// ===== B4: создать матч на основе предыдущего =====
fbx.post('/admin/matches/:id/copy', async (c) => {
  if (!can(c.get('user'), 'football.edit')) return c.json({ error: 'Недостаточно прав' }, 403);
  const src = Number(c.req.param('id'));
  const b = await c.req.json();
  const m = await c.env.DB.prepare('SELECT * FROM matches WHERE id=?').bind(src).first();
  if (!m) return c.json({ error: 'Матч не найден' }, 404);
  if (!b.title || !b.starts_at) return c.json({ error: 'Нужны название и дата нового матча' }, 400);
  const what = { audience: true, tests: true, faq: true, assignments: false, ...(b.copy || {}) };
  const meta = { ...J(m.meta, {}), ...(b.meta || {}), source_match_id: src, map_version: 1, needs_check: ['карта', 'ссылки', 'время сбора'] };
  delete meta.ext_event_id;
  const nm = await c.env.DB.prepare("INSERT INTO matches (title, teams, starts_at, venue, hero_media_id, is_sample, status, meta) VALUES (?,?,?,?,?,0,'draft',?) RETURNING id")
    .bind(b.title, b.teams ?? m.teams, b.starts_at, b.venue ?? m.venue, m.hero_media_id, JSON.stringify(meta)).first();
  const id = nm.id, st = [];
  // общие материалы не копируются, а подключаются к новому матчу (аудитория); результаты остаются у исходного
  if (what.audience) st.push(c.env.DB.prepare('INSERT OR IGNORE INTO fb_audience (kind, item_id, match_id, position_id) SELECT kind, item_id, ?, position_id FROM fb_audience WHERE match_id=?').bind(id, src));
  if (what.faq) st.push(c.env.DB.prepare('INSERT INTO faq (match_id, question, answer, sort, is_sample) SELECT ?, question, answer, sort, 0 FROM faq WHERE match_id=?').bind(id, src));
  if (what.tests) st.push(c.env.DB.prepare(`INSERT INTO tests (section, kind, title, config, status, is_sample) SELECT section, kind, title, json_set(json_remove(config,'$.opens_at','$.closes_at'),'$.match_id',?), 'draft', 0 FROM tests WHERE section='football' AND json_extract(config,'$.match_id')=?`).bind(id, src));
  if (what.handbook) st.push(c.env.DB.prepare(`INSERT INTO fb_handbook (tab, folder, position_id, match_id, replaces_id, title, situation, body, comment, media_ids, variants, roles, sort, status, created_by, updated_at)
    SELECT tab, folder, position_id, ?, replaces_id, title, situation, body, comment, media_ids, variants, roles, sort, 'draft', ?, ? FROM fb_handbook WHERE match_id=?`).bind(id, c.get('user').id, nowIso(), src));
  if (st.length) await c.env.DB.batch(st);
  return c.json({ id, note: 'Новый матч создан черновиком. Проверьте карту, ссылки и время сбора перед публикацией.' });
});

// ===== B5: готовность позиции; фиксация ознакомления со схемой и подтверждение сбора =====
fbx.post('/matches/:id/seen-map', async (c) => {
  const id = Number(c.req.param('id'));
  const x = await access(c, id); if (x.err) return x.err;
  const v = Number(x.match.meta.map_version) || 1;
  await c.env.DB.prepare(`INSERT INTO fb_ready (match_id, user_id, map_seen_at, map_version) VALUES (?1,?2,?3,?4)
    ON CONFLICT(match_id, user_id) DO UPDATE SET map_seen_at=excluded.map_seen_at, map_version=excluded.map_version WHERE fb_ready.map_version IS NOT excluded.map_version`).bind(id, x.u.id, nowIso(), v).run();
  return c.json({ ok: true, version: v });
});
fbx.post('/matches/:id/confirm-gather', async (c) => {
  const id = Number(c.req.param('id'));
  const x = await access(c, id); if (x.err) return x.err;
  const v = Number(x.match.meta.gather_version) || 1;
  await c.env.DB.prepare(`INSERT INTO fb_ready (match_id, user_id, gather_ok_at, gather_version) VALUES (?1,?2,?3,?4)
    ON CONFLICT(match_id, user_id) DO UPDATE SET gather_ok_at=excluded.gather_ok_at, gather_version=excluded.gather_version WHERE fb_ready.gather_version IS NOT excluded.gather_version`).bind(id, x.u.id, nowIso(), v).run();
  return c.json({ ok: true });
});
fbx.get('/matches/:id/ready', async (c) => {
  const id = Number(c.req.param('id'));
  const x = await access(c, id); if (x.err) return x.err;
  if (!x.staff && !x.lead) return c.json({ error: 'Готовность видят руководители позиции' }, 403);
  const want = Number(c.req.query('position_id')) || null;
  const allowed = x.staff ? null : x.pos.filter((p) => LEAD.includes(p.role)).map((p) => p.position_id);
  const posFilter = want ? [want].filter((p) => !allowed || allowed.includes(p)) : allowed;
  if (posFilter && !posFilter.length) return c.json({ error: 'Нет доступа к этой позиции' }, 403);
  const mv = Number(x.match.meta.map_version) || 1, gv = Number(x.match.meta.gather_version) || 1;
  const { results } = await c.env.DB.prepare(`SELECT a.user_id, u.full_name, a.position_id, p.title position, a.role, r.map_seen_at, r.map_version, r.gather_ok_at, r.gather_version,
      (SELECT MAX(CASE WHEN at.status='graded' AND at.score*100.0/NULLIF(at.max_score,0) >= at.pass_pct THEN 1 ELSE 0 END) FROM attempts at WHERE at.user_id=a.user_id AND at.match_id=a.match_id AND at.position_id=a.position_id) passed,
      (SELECT MAX(at.submitted_at) FROM attempts at WHERE at.user_id=a.user_id AND at.match_id=a.match_id AND at.position_id=a.position_id) test_at
    FROM assignments a JOIN users u ON u.id=a.user_id JOIN positions p ON p.id=a.position_id LEFT JOIN fb_ready r ON r.match_id=a.match_id AND r.user_id=a.user_id
    WHERE a.match_id=?1 AND a.role='volunteer' AND (?2 IS NULL OR a.position_id IN (SELECT value FROM json_each(?2))) ORDER BY p.sort, u.full_name`).bind(id, posFilter ? JSON.stringify(posFilter) : null).all();
  const rows = results.map((r) => ({ name: r.full_name, position: r.position, position_id: r.position_id, passed: !!r.passed, test_at: r.test_at, gather: r.gather_version === gv ? r.gather_ok_at : null, map: r.map_version === mv ? r.map_seen_at : null, map_old: !!r.map_seen_at && r.map_version !== mv }));
  return c.json({ summary: { assigned: rows.length, passed: rows.filter((r) => r.passed).length, gather: rows.filter((r) => r.gather).length, no_map: rows.filter((r) => !r.map).length }, rows, map_version: mv });
});

// ===== B6: «Моя смена на Арене» (данные для просмотра без связи, без контактов) =====
fbx.get('/matches/:id/myshift', async (c) => {
  const id = Number(c.req.param('id'));
  const x = await access(c, id); if (x.err) return x.err;
  const m = x.match.meta;
  const { results: leaders } = await c.env.DB.prepare("SELECT u.full_name, a.role, a.position_id FROM assignments a JOIN users u ON u.id=a.user_id WHERE a.match_id=? AND a.role IN ('teamlead','supervisor')").bind(id).all();
  const pos = x.pos[0] || null;
  const data = {
    match: { id, title: x.match.title, starts_at: x.match.starts_at, venue: x.match.venue }, position: pos?.position || null, role: pos?.role || null,
    gather_at: m.gather_at || null, gather_place: m.gather_place || null, gather_photo_media_id: m.gather_photo || null, map_media_id: m.map_media_id || null, map_version: m.map_version || 1,
    leader: leaders.filter((l) => !pos || l.position_id === pos.position_id).map((l) => `${l.full_name} (${l.role === 'supervisor' ? 'супервайзер' : 'тимлид'})`).join(', ') || null,
    note: m.shift_note || null,
  };
  const ver = [...new TextEncoder().encode(JSON.stringify(data))].reduce((h, b) => (h * 31 + b) >>> 0, 7).toString(36);
  return c.json({ ...data, version: ver, generated_at: nowIso() });
});

// ===== B7: «Что учесть на следующем матче» =====
fbx.post('/matches/:id/notes', async (c) => {
  const id = Number(c.req.param('id'));
  const x = await access(c, id); if (x.err) return x.err;
  if (!x.staff && !x.lead) return c.json({ error: 'Заметки оставляют тимлиды и руководители' }, 403);
  const b = await c.req.json();
  const f = (k) => String(b[k] || '').trim().slice(0, 2000);
  if (!f('worked') && !f('confusion') && !f('change')) return c.json({ error: 'Заполните хотя бы одно поле' }, 400);
  const pos = Number(b.position_id) || x.pos.find((p) => LEAD.includes(p.role))?.position_id || null;
  await c.env.DB.prepare('INSERT INTO fb_notes (match_id, position_id, author_id, worked, confusion, change) VALUES (?,?,?,?,?,?)').bind(id, pos, x.u.id, f('worked'), f('confusion'), f('change')).run();
  return c.json({ ok: true });
});
const canNotes = (u) => isOrg(u) || can(u, 'football.results');
fbx.get('/notes', async (c) => {
  if (!canNotes(c.get('user'))) return c.json({ error: 'Обсуждение доступно только организаторам' }, 403);
  const pos = Number(c.req.query('position_id')) || null;
  const { results } = await c.env.DB.prepare(`SELECT n.*, m.title match_title, m.starts_at, p.title position, u.full_name author FROM fb_notes n JOIN matches m ON m.id=n.match_id LEFT JOIN positions p ON p.id=n.position_id LEFT JOIN users u ON u.id=n.author_id
    WHERE (?1 IS NULL OR n.position_id=?1) ORDER BY CASE n.status WHEN 'new' THEN 0 WHEN 'work' THEN 1 ELSE 2 END, n.id DESC LIMIT 300`).bind(pos).all();
  return c.json({ items: results.map((r) => ({ ...r, thread: J(r.thread, []) })) });
});
fbx.put('/notes/:id', async (c) => {
  const u = c.get('user');
  if (!canNotes(u)) return c.json({ error: 'Недостаточно прав' }, 403);
  const b = await c.req.json(), id = Number(c.req.param('id'));
  const n = await c.env.DB.prepare('SELECT thread FROM fb_notes WHERE id=?').bind(id).first();
  if (!n) return c.json({ error: 'Заметка не найдена' }, 404);
  const thread = J(n.thread, []);
  if (String(b.comment || '').trim()) thread.push({ by: u.full_name, at: nowIso(), text: String(b.comment).trim().slice(0, 1000) });
  const st = ['new', 'work', 'done'].includes(b.status) ? b.status : null;
  await c.env.DB.prepare(`UPDATE fb_notes SET status=COALESCE(?1,status), resolution=COALESCE(?2,resolution), thread=?3, resolved_by=CASE WHEN ?1='done' THEN ?4 ELSE resolved_by END, resolved_at=CASE WHEN ?1='done' THEN ?5 ELSE resolved_at END WHERE id=?6`)
    .bind(st, b.resolution ?? null, JSON.stringify(thread), u.id, nowIso(), id).run();
  return c.json({ ok: true });
});

// ===== A68–A70: справочник позиции =====
const canHb = (u) => can(u, 'football.handbook') || can(u, 'football.edit');
fbx.get('/handbook', async (c) => {
  const u = c.get('user');
  const pos = Number(c.req.query('position_id')) || null, match = Number(c.req.query('match_id')) || null;
  const edit = canHb(u) && c.req.query('edit') === '1';
  let roleSet = null, posSet = null;
  if (!edit && !isFootballStaff(u)) {
    const roles = await myRoles(c, u.id, match);
    const my = match ? positionsFor(roles, match) : [...roles.asg, ...roles.perm];
    if (!my.length) return c.json({ error: 'Справочник открыт участникам позиции' }, 403);
    roleSet = [...new Set(my.map((p) => p.role))]; posSet = [...new Set(my.map((p) => p.position_id))];
  }
  const { results } = await c.env.DB.prepare(`SELECT * FROM fb_handbook WHERE (?1 IS NULL OR position_id IS NULL OR position_id=?1) AND (match_id IS NULL OR match_id=?2) ${edit ? '' : "AND status='published'"} ORDER BY tab, folder, sort, id`).bind(pos, match).all();
  let items = results.map((r) => ({ ...r, media_ids: J(r.media_ids, []), variants: J(r.variants, []), roles: J(r.roles, []) }));
  // замена общего материала на одну игру
  const replaced = new Set(items.filter((i) => i.match_id && i.replaces_id).map((i) => i.replaces_id));
  items = items.filter((i) => !replaced.has(i.id));
  if (roleSet) items = items.filter((i) => (i.position_id == null || posSet.includes(i.position_id)) && (i.roles.length ? i.roles.some((r) => roleSet.includes(r)) : roleSet.some((r) => LEAD.includes(r))));
  if (!edit) items = items.map(({ comment, ...i }) => (canHb(u) ? { ...i, comment } : i)); // внутренний комментарий — только редакторам
  const tabs = (await setting(c, 'fb_tabs', {})).tabs || null;
  return c.json({ items, tabs, can_edit: canHb(u) });
});
fbx.post('/handbook', async (c) => {
  const u = c.get('user'); if (!canHb(u)) return c.json({ error: 'Недостаточно прав' }, 403);
  const b = await c.req.json();
  if (!b.tab || !String(b.title || '').trim()) return c.json({ error: 'Нужны вкладка и название' }, 400);
  const r = await c.env.DB.prepare(`INSERT INTO fb_handbook (tab, folder, position_id, match_id, replaces_id, title, situation, body, comment, media_ids, variants, roles, sort, status, created_by, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id`)
    .bind(b.tab, b.folder || null, b.position_id || null, b.match_id || null, b.replaces_id || null, String(b.title).trim(), b.situation || null, b.body || null, b.comment || null, JSON.stringify(b.media_ids || []), JSON.stringify(b.variants || []), JSON.stringify(b.roles || []), Number(b.sort) || 0, b.status || 'draft', u.id, nowIso()).first();
  return c.json({ id: r.id });
});
fbx.put('/handbook/:id', async (c) => {
  const u = c.get('user'); if (!canHb(u)) return c.json({ error: 'Недостаточно прав' }, 403);
  const b = await c.req.json();
  const vals = [b.tab, b.folder || null, b.position_id || null, b.match_id || null, b.replaces_id || null, String(b.title || '').trim(), b.situation || null, b.body || null, b.comment || null, JSON.stringify(b.media_ids || []), JSON.stringify(b.variants || []), JSON.stringify(b.roles || []), Number(b.sort) || 0, b.status || 'draft'];
  await c.env.DB.prepare(`UPDATE fb_handbook SET tab=?1, folder=?2, position_id=?3, match_id=?4, replaces_id=?5, title=?6, situation=?7, body=?8, comment=?9, media_ids=?10, variants=?11, roles=?12, sort=?13, status=?14, version=version+1, updated_at=?15
    WHERE id=?16 AND (tab IS NOT ?1 OR folder IS NOT ?2 OR position_id IS NOT ?3 OR match_id IS NOT ?4 OR replaces_id IS NOT ?5 OR title IS NOT ?6 OR situation IS NOT ?7 OR body IS NOT ?8 OR comment IS NOT ?9 OR media_ids IS NOT ?10 OR variants IS NOT ?11 OR roles IS NOT ?12 OR sort IS NOT ?13 OR status IS NOT ?14)`)
    .bind(...vals, nowIso(), Number(c.req.param('id'))).run();
  return c.json({ ok: true });
});
fbx.delete('/handbook/:id', async (c) => {
  if (!canHb(c.get('user'))) return c.json({ error: 'Недостаточно прав' }, 403);
  await c.env.DB.prepare('DELETE FROM fb_handbook WHERE id=?').bind(Number(c.req.param('id'))).run();
  return c.json({ ok: true });
});

// ===== A71–A75: система лояльности =====
const canLoy = (u) => can(u, 'loyalty.manage');
/** Группа руководителя: позиции, где он тимлид/супервайзер (на матче или постоянно) */
async function loyScope(c, u) {
  if (canLoy(u)) return { all: true };
  const roles = await myRoles(c, u.id);
  const pos = new Set([...roles.asg.filter((a) => ['teamlead', 'supervisor'].includes(a.role)).map((a) => a.position_id), ...roles.perm.filter((p) => ['teamlead', 'supervisor'].includes(p.role)).map((p) => p.position_id)]);
  return { all: false, positions: [...pos] };
}
fbx.get('/loyalty/rules', async (c) => {
  const u = c.get('user');
  const s = J((await c.env.DB.prepare("SELECT value FROM settings WHERE key='loyalty'").first())?.value, {});
  if (!canLoy(u) && !s.published) return c.json({ error: 'Правила ещё не открыты волонтёрам' }, 403);
  const hist = canLoy(u) ? (await c.env.DB.prepare("SELECT id, saved_at AS created_at FROM settings_history WHERE key='loyalty' ORDER BY id DESC LIMIT 10").all()).results : [];
  return c.json({ rules: s.rules || [], published: !!s.published, editions: hist, can_edit: canLoy(u) });
});
fbx.put('/loyalty/rules', async (c) => {
  if (!canLoy(c.get('user'))) return c.json({ error: 'Недостаточно прав' }, 403);
  const b = await c.req.json();
  await saveSetting(c, 'loyalty', { rules: (b.rules || []).slice(0, 200), published: !!b.published });
  return c.json({ ok: true });
});
fbx.get('/loyalty/registry', async (c) => {
  const u = c.get('user');
  const sc = await loyScope(c, u);
  if (!sc.all && !sc.positions.length) return c.json({ error: 'Реестр доступен владельцу и руководителям групп' }, 403);
  const q = (k) => c.req.query(k) || null;
  const { results: ms } = await c.env.DB.prepare(`SELECT id, title, starts_at, meta FROM matches WHERE starts_at < ?1 AND status<>'draft' AND (?2 IS NULL OR json_extract(meta,'$.season')=?2) AND (?3 IS NULL OR starts_at>=?3) AND (?4 IS NULL OR starts_at<=?4) AND (?5 IS NULL OR id=?5) ORDER BY starts_at`)
    .bind(new Date(Date.now() + 86400e3).toISOString(), q('season'), q('from'), q('to'), q('match_id') ? Number(q('match_id')) : null).all();
  const ids = ms.map((m) => m.id);
  const pos = q('position_id') ? [Number(q('position_id'))] : sc.all ? null : sc.positions;
  const [ar, mr, pr] = await c.env.DB.batch([
    c.env.DB.prepare(`SELECT a.user_id, a.match_id, a.position_id, u.full_name, u.phone, p.title position FROM assignments a JOIN users u ON u.id=a.user_id JOIN positions p ON p.id=a.position_id
      WHERE a.role='volunteer' AND a.match_id IN (SELECT value FROM json_each(?1)) AND (?2 IS NULL OR a.position_id IN (SELECT value FROM json_each(?2)))`).bind(JSON.stringify(ids), pos ? JSON.stringify(pos) : null),
    c.env.DB.prepare('SELECT match_id, user_id, value, reason, at FROM loyalty_marks WHERE match_id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(ids)),
    c.env.DB.prepare('SELECT user_id, SUM(points) pts FROM loyalty_points GROUP BY user_id'),
  ]);
  const marks = new Map(mr.results.map((r) => [`${r.match_id}:${r.user_id}`, r]));
  const pts = new Map(pr.results.map((r) => [r.user_id, r.pts]));
  const users = new Map();
  for (const a of ar.results) {
    const row = users.get(a.user_id) || { user_id: a.user_id, name: a.full_name, phone: sc.all ? a.phone : null, positions: new Set(), cells: {}, total: 0 };
    row.positions.add(a.position);
    const mk = marks.get(`${a.match_id}:${a.user_id}`);
    // одна единица на матч: несколько позиций одного человека на игре не удваивают посещение
    row.cells[a.match_id] = mk ? { v: mk.value, reason: mk.reason } : { v: null, label: 'Назначен' };
    users.set(a.user_id, row);
  }
  const rows = [...users.values()].map((r) => ({ ...r, positions: [...r.positions], total: Object.values(r.cells).filter((x) => x.v === 1).length, points: pts.get(r.user_id) || 0 }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'ru'));
  return c.json({ matches: ms.map((m) => ({ id: m.id, title: m.title, starts_at: m.starts_at, past: Date.parse(m.starts_at) < Date.now() })), rows, scope: sc.all ? 'all' : 'group' });
});
async function canMark(c, u, matchId, userId) {
  const sc = await loyScope(c, u);
  if (sc.all) return true;
  if (!sc.positions.length) return false;
  const r = await c.env.DB.prepare('SELECT 1 FROM assignments WHERE match_id=? AND user_id=? AND position_id IN (SELECT value FROM json_each(?))').bind(matchId, userId, JSON.stringify(sc.positions)).first();
  return !!r;
}
fbx.put('/loyalty/mark', async (c) => {
  const u = c.get('user'), b = await c.req.json();
  const mid = Number(b.match_id), uid = Number(b.user_id);
  if (!(await canMark(c, u, mid, uid))) return c.json({ error: 'Можно отмечать только волонтёров своей группы' }, 403);
  const m = await c.env.DB.prepare('SELECT starts_at FROM matches WHERE id=?').bind(mid).first();
  if (!m || Date.parse(m.starts_at) > Date.now()) return c.json({ error: 'Посещение отмечается после игры' }, 400);
  if (b.value === null) { await c.env.DB.prepare('DELETE FROM loyalty_marks WHERE match_id=? AND user_id=?').bind(mid, uid).run(); return c.json({ ok: true }); }
  const v = Number(b.value) ? 1 : 0;
  if (!String(b.reason || '').trim() && v === 0) return c.json({ error: 'Для неявки укажите причину (журнал «кто, когда, зачем»)' }, 400);
  await c.env.DB.prepare(`INSERT INTO loyalty_marks (match_id, user_id, value, reason, by_user, at) VALUES (?1,?2,?3,?4,?5,?6)
    ON CONFLICT(match_id, user_id) DO UPDATE SET value=excluded.value, reason=excluded.reason, by_user=excluded.by_user, at=excluded.at WHERE loyalty_marks.value IS NOT excluded.value OR loyalty_marks.reason IS NOT excluded.reason`)
    .bind(mid, uid, v, String(b.reason || '').slice(0, 500) || null, u.id, nowIso()).run();
  return c.json({ ok: true });
});
fbx.post('/loyalty/points', async (c) => {
  const u = c.get('user'), b = await c.req.json();
  const uid = Number(b.user_id);
  if (!canLoy(u) && !(b.match_id && (await canMark(c, u, Number(b.match_id), uid)))) return c.json({ error: 'Недостаточно прав' }, 403);
  if (!Number(b.points) || !String(b.reason || '').trim()) return c.json({ error: 'Нужны баллы и пояснение' }, 400);
  await c.env.DB.prepare('INSERT INTO loyalty_points (user_id, match_id, points, reason, rule, by_user) VALUES (?,?,?,?,?,?)').bind(uid, Number(b.match_id) || null, Number(b.points), String(b.reason).slice(0, 500), b.rule || null, u.id).run();
  return c.json({ ok: true });
});
fbx.get('/loyalty/points', async (c) => {
  const u = c.get('user');
  const uid = Number(c.req.query('user_id')) || u.id;
  if (uid !== u.id && !canLoy(u)) { const sc = await loyScope(c, u); if (!sc.positions?.length) return c.json({ error: 'Недостаточно прав' }, 403); }
  const { results } = await c.env.DB.prepare('SELECT p.*, m.title match_title, b.full_name by_name FROM loyalty_points p LEFT JOIN matches m ON m.id=p.match_id LEFT JOIN users b ON b.id=p.by_user WHERE p.user_id=? ORDER BY p.id DESC').bind(uid).all();
  return c.json({ items: results });
});
fbx.get('/loyalty/me', async (c) => {
  const u = c.get('user');
  const [mr, pr] = await c.env.DB.batch([
    c.env.DB.prepare("SELECT m.id, m.title, m.starts_at, l.value FROM assignments a JOIN matches m ON m.id=a.match_id LEFT JOIN loyalty_marks l ON l.match_id=a.match_id AND l.user_id=a.user_id WHERE a.user_id=? AND a.role='volunteer' GROUP BY m.id ORDER BY m.starts_at DESC").bind(u.id),
    c.env.DB.prepare('SELECT points, reason, rule, at, match_id FROM loyalty_points WHERE user_id=? ORDER BY id DESC').bind(u.id),
  ]);
  return c.json({ matches: mr.results, visits: mr.results.filter((m) => m.value === 1).length, points: pr.results.reduce((s, p) => s + p.points, 0), log: pr.results });
});
fbx.get('/loyalty/log', async (c) => {
  if (!canLoy(c.get('user'))) return c.json({ error: 'Недостаточно прав' }, 403);
  const { results } = await c.env.DB.prepare(`SELECT 'mark' kind, l.at, b.full_name by_name, u.full_name who, m.title match_title, l.value val, l.reason FROM loyalty_marks l JOIN users u ON u.id=l.user_id LEFT JOIN users b ON b.id=l.by_user LEFT JOIN matches m ON m.id=l.match_id
    UNION ALL SELECT 'points', p.at, b.full_name, u.full_name, m.title, p.points, p.reason FROM loyalty_points p JOIN users u ON u.id=p.user_id LEFT JOIN users b ON b.id=p.by_user LEFT JOIN matches m ON m.id=p.match_id
    ORDER BY 2 DESC LIMIT 300`).all();
  return c.json({ items: results });
});
