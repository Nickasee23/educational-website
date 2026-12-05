// Оперативные данные по ГПД (ТЗ-2): маршруты (обороты), номера поездов, обороты на конечных, заходы/выходы из депо.
// Модель: у каждого маршрута один поезд. Отправления с Космонавтов берутся из станционной таблицы (точно),
// порядок поездов на конечной — FIFO (проверено по подписям маршрутов на ГПД); время оборота на Ботанической — по ГПД (целые минуты).
// Остальное (путь II, заходы в депо) — «требует сверки» (± минута).
import { STATIONS, OFFSETS, RUN } from '../../../web/src/lib/schedule-core.js';
const OFF_I = OFFSETS.I, OFF_II = OFFSETS.II;
export { RUN };
export function buildOps(inp) {
  const exitMin = inp.exit_min, entryMin = inp.entry_min;
  const K = [];
  for (const h of Object.keys(inp.kos).map(Number).sort((a, b) => a - b)) for (const m of inp.kos[h]) K.push(h * 60 + m);
  const warnings = [];
  // слоты на Космонавтах: пассажирские отправления, пустые выходы, заходы в депо
  const slots = K.map((t) => ({ t, kind: 'dep' }));
  for (const e of inp.empty_exits) slots.push({ t: e.kos, kind: 'xdep', route: e.route, train: e.train, e });
  for (const [t, r] of inp.entries) slots.push({ t: t - entryMin, kind: 'entry', route: r, depot: t });
  slots.sort((a, b) => a.t - b.t || (a.kind === 'entry' ? 1 : -1));
  const exits = inp.exits.map(([t, r]) => ({ t, r, used: false }));
  const q = [], last = {}, trips = [], ev = []; // trips: Космонавтов→Ботаническая
  const MIN_RET = 38 + 2.5;
  for (const s of slots) {
    if (s.kind === 'xdep') { trips.push({ route: s.route, t: s.t, p: 0, train: s.train, first: true }); last[s.route] = s.t; q.push(s.route); ev.push({ t: s.e.depot, kind: 'exit', route: s.route, kos: s.t }); }
    else if (s.kind === 'dep') {
      const c = exits.filter((e) => !e.used && Math.abs(e.t + exitMin - s.t) <= 2);
      if (c.length) { const e = c.reduce((a, b) => (Math.abs(a.t + exitMin - s.t) <= Math.abs(b.t + exitMin - s.t) ? a : b)); e.used = true; trips.push({ route: e.r, t: s.t, p: 1, first: true }); q.push(e.r); last[e.r] = s.t; ev.push({ t: s.t - exitMin, kind: 'exit', route: e.r, kos: s.t }); }
      else if (q.length && last[q[0]] + MIN_RET <= s.t) { const r = q.shift(); trips.push({ route: r, t: s.t, p: 1, prev: last[r] }); last[r] = s.t; q.push(r); }
      else warnings.push(`нет поезда для отправления ${s.t}`);
    } else {
      const i = q.indexOf(s.route);
      if (i < 0) warnings.push(`заход маршрута ${s.route} в ${s.depot}: поезда нет в очереди`); else q.splice(i, 1);
      ev.push({ t: s.depot, kind: 'entry', route: s.route, leave: s.t });
    }
  }
  for (const e of exits) if (!e.used) warnings.push(`выход ${e.t} (маршрут ${e.r}) не сопоставлен`);
  // Ботаническая: прибытие = отправление + 19:00, оборот Tб по ГПД (целые минуты)
  const tb = [...inp.tb].sort((a, b) => a[0] - b[0]);
  const tbAt = (a, hourOver) => {
    const h = Math.floor(a / 60);
    if (hourOver[h] === 'all=5') return 5;
    if (hourOver[h] && hourOver[h].startsWith('last5')) { const hs = arrivals.filter((x) => Math.floor(x / 60) === h).sort((x, y) => x - y); return hs.slice(-5).includes(a) ? 5 : 4; }
    const near = tb.filter(([t]) => Math.abs(t - a) <= 0.6); if (near.length) return near[0][1];
    const p = [...tb].reverse().find(([t]) => t < a), n = tb.find(([t]) => t > a);
    if (p && n && p[1] === n[1]) return p[1];
    return p && n ? (a - p[0] <= n[0] - a ? p[1] : n[1]) : (p || n)[1];
  };
  const arrivals = trips.map((x) => (x.p ? x.t + 19 : inp.empty_exits.find((e) => e.kos === x.t).bot_arr));
  const ovr = Object.fromEntries(Object.entries(inp.tb_hour_overrides || {}).map(([k, v]) => [Number(k), v]));
  const II = trips.map((x, i) => {
    const a = arrivals[i];
    if (!x.p) { const e = inp.empty_exits.find((z) => z.kos === x.t); return { route: x.route, t: e.bot_dep, prevT: x.t, tb: e.bot_dep - e.bot_arr, p: 1, flag: true }; }
    const T = tbAt(a, ovr); return { route: x.route, t: a + T, prevT: x.t, tb: T, p: 1 };
  });
  // последний пустой рейс (5102): последний по времени отправления II пути — в депо
  II.sort((a, b) => a.t - b.t);
  const lastII = II[II.length - 1]; lastII.p = 0; lastII.train = inp.last_empty.train;
  if (lastII.route !== inp.last_empty.route) warnings.push(`последний рейс II пути: маршрут ${lastII.route}, ожидался ${inp.last_empty.route}`);
  let n = 0; for (const x of II) { if (x.p) { n += 2; x.train = n; } }
  let m = 0; const I = trips.filter((x) => x.p).map((x) => ({ ...x, train: (m += 2) - 1 }));
  // контроль: Tk = следующее отправление Космонавтов − (Bот-отправление + 19) должно быть ≥ 2.5 мин
  const byRoute = {};
  for (const x of trips) (byRoute[x.route] ||= []).push(x);
  const res_entries = ev.filter((e) => e.kind === 'entry');
  let tkWarn = 0;
  for (const x of II) {
    const nx = trips.filter((y) => y.route === x.route && y.t > x.prevT).sort((a, b) => a.t - b.t)[0];
    const goesDepot = nx && res_entries.some((e) => e.route === x.route && e.leave >= x.t + 19 && e.leave < nx.t);
    if (nx && !goesDepot) { const tk = nx.t - (x.t + 19); x.tk = tk; if (tk < 2.5 || tk > 9 + 8) { tkWarn++; warnings.push(`оборот на Космонавтах ${Math.round(tk * 10) / 10} мин (маршрут ${x.route}, ${x.t})`); } }
  }
  return { K, I, II, ev, warnings, tkWarn, trips };
}
const sec = (m) => Math.round(m * 60);
export function toData(res, inp) {
  const I = {}, II = {};
  for (const id of STATIONS.map((s) => s.id)) { if (id === 'bot') continue; I[id] = []; }
  for (const id of STATIONS.map((s) => s.id)) { if (id === 'kos') continue; II[id] = []; }
  for (const x of res.I) for (const id of Object.keys(I)) I[id].push(sec(x.t) + OFF_I[id]);
  for (const x of res.II) if (x.p) for (const id of Object.keys(II)) if (id !== 'bot') II[id].push(sec(x.t) + OFF_II[id]);
  II.bot = res.II.filter((x) => x.p).map((x) => sec(x.t));
  delete I.bot;
  // конечные не хранят «отправления» своего направления; II.bot — начальная станция II пути, I.kos — I пути
  const trips = [];
  for (const x of res.trips) trips.push([x.p ? x.train ?? res.I.find((y) => y.t === x.t).train : x.train, x.route, x.p ? 1 : 0, 0, sec(x.t), RUN]);
  for (const x of res.II) trips.push([x.train, x.route, x.p, 1, sec(x.t), RUN]);
  trips.sort((a, b) => a[4] - b[4]);
  const depot = { exits: res.ev.filter((e) => e.kind === 'exit').map((e) => [sec(e.t), e.route, sec(e.kos)]).sort((a, b) => a[0] - b[0]), entries: res.ev.filter((e) => e.kind === 'entry').map((e) => [sec(e.t), e.route, sec(e.leave)]).sort((a, b) => a[0] - b[0]), exit_sec: sec(inp.exit_min), entry_sec: sec(inp.entry_min) };
  // остальные станции восстанавливаются на клиенте по перегонным временам (expandSchedule) — меньше трафик
  return { I, II, ops: { v: 1, trips, depot }, full: { I, II } };
}
