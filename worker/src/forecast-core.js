// Воспроизводимый прогноз первой версии (ТЗ стр. 13): очки за игру и разница мячей за игру за сезон и последние 5 матчей,
// с учётом домашних/выездных показателей. Веса и порог близости — в настройке 'forecast'. Проценты не выводятся (нет калибровки).
export const FORECAST_DEFAULT = { weights: { season: 0.5, last5: 0.3, venue: 0.2 }, gd_weight: 0.5, home_adv: 0.1, threshold: 0.25, draw_share: 0.35, min_games: 3 };
const part = (x, cfg) => (x && x.n ? x.ppg + cfg.gd_weight * x.gdpg : null);
export function teamScore(t, cfg) {
  let s = 0, w = 0;
  for (const k of ['season', 'last5', 'venue']) { const v = part(t[k], cfg); if (v != null) { s += cfg.weights[k] * v; w += cfg.weights[k]; } }
  return w ? s / w : null;
}
export function predict(home, away, cfg0 = {}) {
  const cfg = { ...FORECAST_DEFAULT, ...cfg0, weights: { ...FORECAST_DEFAULT.weights, ...(cfg0.weights || {}) } };
  if (!home?.season?.n || !away?.season?.n || home.season.n < cfg.min_games || away.season.n < cfg.min_games) return { outcome: 'nodata', text: 'Недостаточно данных для прогноза' };
  const h = teamScore(home, cfg) + cfg.home_adv, a = teamScore(away, cfg), diff = Math.round((h - a) * 100) / 100;
  let outcome = diff >= cfg.threshold ? 'home' : diff <= -cfg.threshold ? 'away' : 'none';
  if (outcome === 'none' && (home.season.draws || 0) / home.season.n >= cfg.draw_share && (away.season.draws || 0) / away.season.n >= cfg.draw_share) outcome = 'draw';
  const text = { home: 'Победа хозяев', away: 'Победа гостей', draw: 'Ничья', none: 'Явного фаворита нет' }[outcome];
  return { outcome, text, score_home: Math.round(h * 100) / 100, score_away: Math.round(a * 100) / 100, diff, cfg };
}
/** Статистика команды по списку завершённых матчей (с её точки зрения). matches: [{date, home_id, away_id, hs, as}] */
export function teamStats(teamId, matches, venue) {
  const f = (list) => {
    let pts = 0, gd = 0, w = 0, d = 0, l = 0;
    for (const m of list) {
      const home = String(m.home_id) === String(teamId), gf = home ? m.hs : m.as, ga = home ? m.as : m.hs;
      gd += gf - ga; if (gf > ga) { pts += 3; w++; } else if (gf === ga) { pts += 1; d++; } else l++;
    }
    const n = list.length;
    return { n, ppg: n ? Math.round((pts / n) * 100) / 100 : 0, gdpg: n ? Math.round((gd / n) * 100) / 100 : 0, wins: w, draws: d, losses: l, points: pts };
  };
  const sorted = [...matches].sort((a, b) => (a.date < b.date ? 1 : -1));
  const ven = sorted.filter((m) => (venue === 'home' ? String(m.home_id) === String(teamId) : String(m.away_id) === String(teamId)));
  return { season: f(sorted), last5: f(sorted.slice(0, 5)), venue: f(ven) };
}
