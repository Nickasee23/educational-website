// «Поезда на линии»: горизонтальная схема, поезда 81-717 (собственная SVG-графика), оборот, ССВ и электродепо.
// Положение — расчётное по графику (ГПД рабочего дня); задержки в реальном времени не отображаются.
import { useMemo, useRef, useState } from 'preact/hooks';
import { Card } from '../ui.jsx';
import { STATIONS, TRACKS, DAY_TYPES, CFG_DEFAULT, ekb, countdown, dayTypeOf, buildTrips, trainsAt, trainKind, addDay, NIGHT_WINDOW } from '../lib/schedule-core.js';
import { opsAt, depotCount } from '../lib/schedule-ops.js';

const X0 = 200, K = 0.55, YI = 128, YII = 164, STUB = 34;
const OFF_X = { kos: 0, uralmash: 140, mash: 260, uralskaya: 460, dinamo: 570, p1905: 680, geol: 790, chk: 1000, bot: 1140 };
const sx = (id) => X0 + OFF_X[id] * K;
const XS = STATIONS.map((s) => sx(s.id));
const xAt = (pos) => { const i = Math.min(7, Math.max(0, Math.floor(pos))); return XS[i] + (XS[i + 1] - XS[i]) * (pos - i); };
const X_BOT_END = XS[8] + STUB, X_KOS_END = XS[0] - STUB;
// ССВ: от тупика Космонавтов вниз и влево к депо
const BR = [[X_KOS_END, (YI + YII) / 2 + 18], [X_KOS_END, 232], [X_KOS_END - 22, 252], [92, 252]];
const BR_LEN = BR.slice(1).map((p, i) => Math.hypot(p[0] - BR[i][0], p[1] - BR[i][1]));
const BR_TOT = BR_LEN.reduce((a, b) => a + b, 0);
function brPoint(f) {
  let d = Math.min(1, Math.max(0, f)) * BR_TOT;
  for (let i = 0; i < BR_LEN.length; i++) { if (d <= BR_LEN[i] || i === BR_LEN.length - 1) { const t = BR_LEN[i] ? d / BR_LEN[i] : 0; return [BR[i][0] + (BR[i + 1][0] - BR[i][0]) * t, BR[i][1] + (BR[i + 1][1] - BR[i][1]) * t]; } d -= BR_LEN[i]; }
  return BR[BR.length - 1];
}
const stName = (id) => STATIONS.find((s) => s.id === id)?.name || id;
const ROUTE_COLORS = ['#1e5aa8', '#0d6b3a', '#b45309', '#7c3aed', '#be123c', '#0e7490', '#4d7c0f', '#a21caf', '#c2410c', '#0f766e', '#4338ca', '#9f1239'];
const rc = (r) => ROUTE_COLORS[(Number(r) || 0) % ROUTE_COLORS.length];

/** Поезд 81-717, вид спереди: тёмно-синий корпус, голубая полоса, лобовое стекло, две фары. Размер 30×20, центр в (0,0). */
function Train({ np, dir }) {
  const body = np ? '#b0bec5' : '#1e5aa8', band = np ? '#cfd8dc' : '#8ec5ff', edge = np ? '#607d8b' : '#0d2b52';
  return (<g class={np ? 'trn np' : 'trn'}>
    <rect x="-15" y="-10" width="30" height="20" rx="5" fill={body} stroke={edge} stroke-width="1.5" stroke-dasharray={np ? '3 2' : undefined} />
    <rect x="-15" y="2" width="30" height="5" fill={band} />
    <rect x="-10" y="-7" width="20" height="8" rx="2" fill="#e8f4ff" stroke={edge} stroke-width="1" />
    <line x1="0" y1="-7" x2="0" y2="1" stroke={edge} stroke-width="1" />
    <circle cx="-9" cy="5" r="2.2" fill="#fff6a8" stroke={edge} stroke-width=".6" /><circle cx="9" cy="5" r="2.2" fill="#fff6a8" stroke={edge} stroke-width=".6" />
    <path d={dir > 0 ? 'M 19 -5 L 27 0 L 19 5 Z' : 'M -19 -5 L -27 0 L -19 5 Z'} fill={np ? '#78909c' : '#0d2b52'} />
  </g>);
}
function place(m) {
  // → { x, y, dir, text, sub } положение и подпись маркера
  const mid = (YI + YII) / 2;
  if (m.kind === 'branch') { const f = m.dir === 'out' ? 1 - m.frac : m.frac; const [x, y] = brPoint(f); return { x, y, dir: m.dir === 'out' ? 1 : -1, branch: true }; }
  if (m.kind === 'turn') return { x: m.st === 'bot' ? X_BOT_END : X_KOS_END, y: mid, dir: m.st === 'bot' ? -1 : 1, stub: true };
  if (m.kind === 'wait') return { x: X_KOS_END, y: mid, dir: 1, stub: true };
  const y = m.track === 'I' ? YI : YII;
  return { x: xAt(m.pos), y, dir: m.track === 'I' ? 1 : -1 };
}
function describe(m) {
  const who = m.n ? `Поезд № ${m.n}` : 'Поезд';
  const pass = m.n ? `${trainKind(m.p)}` : '';
  const route = m.route != null ? ` · маршрут ${m.route}` : '';
  let where = '';
  if (m.kind === 'run') where = `в пути: ${stName(m.from)} → ${stName(m.to)}${m.arr ? `, прибытие через ${countdown(Math.max(0, Math.round(m.arr - (m.at ?? 0))))}` : ''}`;
  else if (m.kind === 'dwell') where = `на станции «${stName(m.st)}»${m.dep != null && m.left != null ? `, отправление через ${countdown(m.left)}` : ''}`;
  else if (m.kind === 'turn') where = `оборот на ${m.st === 'bot' ? 'Ботанической' : 'Космонавтов'}, отправление через ${countdown(Math.max(0, m.until))}`;
  else if (m.kind === 'wait') where = m.toDepot ? `ждёт заезда в депо, через ${countdown(Math.max(0, m.until))}` : `ждёт отправления на Космонавтах, через ${countdown(Math.max(0, m.until))}`;
  else if (m.kind === 'branch') where = m.dir === 'out' ? `выход из депо по ССВ, на Космонавтах через ${countdown(Math.max(0, Math.round(m.left)))}` : `заезд в депо по ССВ, в депо через ${countdown(Math.max(0, Math.round(m.left)))}`;
  return { who, pass, route, where };
}

export default function LineView({ data, assign, now, config }) {
  const [sel, setSel] = useState(null), box = useRef(null);
  const cfg = { ...CFG_DEFAULT, ...(config || {}) };
  const L = ekb(now), night = L.sec < NIGHT_WINDOW, prevD = addDay(L.date, -1);
  const dayT = dayTypeOf(L.date, assign), dayP = dayTypeOf(prevD, assign);
  const opsT = data?.days?.[dayT]?.ops || null, opsP = night ? data?.days?.[dayP]?.ops || null : null;
  const fbT = useMemo(() => (opsT ? null : buildTrips(data, dayT)), [data, dayT, opsT]);
  const fbP = useMemo(() => (night && !opsP ? buildTrips(data, dayP) : null), [data, dayP, night, opsP]);
  const stamp = (arr, base) => (arr || []).map((m) => ({ ...m, at: base }));
  let markers = [...stamp(opsP && opsAt(opsP, L.sec + 86400, cfg), L.sec + 86400), ...stamp(opsT && opsAt(opsT, L.sec, cfg), L.sec)];
  for (const m of markers) { if (m.kind === 'dwell' && m.dep != null) m.left = Math.max(0, Math.round(m.dep - m.at)); }
  const fb = [...(fbP ? trainsAt(fbP, L.sec + 86400) : []), ...(fbT ? trainsAt(fbT, L.sec) : [])].map((x) => ({ id: x.id, route: null, n: null, p: 1, track: x.track, kind: x.kind === 'end' ? 'dwell' : x.kind, pos: x.pos, from: x.from, to: x.to, st: x.st, at: L.sec, left: x.dep != null ? Math.max(0, x.dep - L.sec) : null, dep: x.dep, until: x.to != null && x.kind === 'turn' ? x.to - L.sec : 0 }));
  if (!opsT && !opsP) markers = fb;
  const noData = !opsT && !opsP && !fbT && !fbP;
  const withOps = !!(opsT || opsP);
  const ops = night && opsP ? opsP : opsT, sec = night && opsP ? L.sec + 86400 : L.sec;
  const depot = ops ? depotCount(ops, sec, cfg.depot_start) : null;
  const onLine = markers.filter((m) => m.kind !== 'branch' && m.kind !== 'wait').length;
  const m = markers.find((x) => x.id === sel), full = () => { const el = box.current; if (!document.fullscreenElement) el?.requestFullscreen?.(); else document.exitFullscreen?.(); };
  const dsc = m ? describe(m) : null;
  const H = 300;
  return (
    <div class="sched-line" ref={box}>
      <div class="line-bar"><span>На линии <b class="tnum">{onLine}</b></span>{depot != null && <span>В депо <b class="tnum">{Math.max(0, depot)}</b></span>}
        <span class="muted small">расчёт по графику{withOps ? ' · по ГПД' : ''}</span><button class="link" onClick={full}>Во весь экран</button></div>
      {noData ? <p class="sched-note">Нет подтверждённых данных для типа дня «{DAY_TYPES[dayT]}»</p> :
        <div class="line-scroll"><svg viewBox={`0 0 940 ${H}`} width="940" height={H} class="sched-svg" role="img" aria-label="Горизонтальная схема линии с поездами">
          <defs><marker id="arrI" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6z" fill="#0d6b3a" /></marker></defs>
          {/* пути: I (→ к Ботанической), II (← к Космонавтов), тупики и разворотные петли */}
          <path d={`M ${X_KOS_END} ${YI} H ${X_BOT_END} Q ${X_BOT_END + 14} ${YI} ${X_BOT_END + 14} ${(YI + YII) / 2} Q ${X_BOT_END + 14} ${YII} ${X_BOT_END} ${YII} H ${X_KOS_END} Q ${X_KOS_END - 14} ${YII} ${X_KOS_END - 14} ${(YI + YII) / 2} Q ${X_KOS_END - 14} ${YI} ${X_KOS_END} ${YI}`} class="lane" fill="none" />
          <text x={X_KOS_END - 24} y={YI + 4} class="lane-t" text-anchor="end">I →</text><text x={X_KOS_END - 24} y={YII + 4} class="lane-t" text-anchor="end">II ←</text>
          <path d={BR.map((p, i) => `${i ? 'L' : 'M'} ${p[0]} ${p[1]}`).join(' ')} class="depot" fill="none" />
          <text x="104" y="268" class="st-t small">ССВ</text>
          <g><rect x="20" y="232" width="72" height="40" rx="6" class="depotbox" /><text x="56" y="249" text-anchor="middle" class="st-t">эл. депо</text><text x="56" y="262" text-anchor="middle" class="st-t small">Калиновское</text>
            {depot != null && <text x="56" y="226" text-anchor="middle" class="depot-n tnum">{Math.max(0, depot)}</text>}</g>
          {STATIONS.map((s, i) => { const x = XS[i], term = i === 0 || i === 8; return (<g key={s.id}>
            <line x1={x} y1={YI - 8} x2={x} y2={YII + 8} class="stk" /><circle cx={x} cy={YI} r={term ? 5 : 3.5} class="st" /><circle cx={x} cy={YII} r={term ? 5 : 3.5} class="st" />
            <text transform={`translate(${x + 4} ${YI - 40}) rotate(-38)`} class="st-t">{s.name}</text></g>); })}
          {/* поезда */}
          {markers.map((x) => { const p = place(x), at = x.kind === 'dwell'; return (
            <g key={x.id} class={`tr tr-${x.kind} ${sel === x.id ? 'on' : ''}`} style={`transform:translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`} onClick={() => setSel(sel === x.id ? null : x.id)} role="button" tabIndex={0}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSel(x.id)} aria-label={`${describe(x).who}, ${describe(x).where}`}>
              {at && <circle r="17" class="halo" />}
              <Train np={!x.p} dir={p.dir} />
              {x.route != null && <g transform={`translate(${p.dir > 0 ? -22 : 22} ${x.track === 'II' || p.branch ? 16 : -16})`}><circle r="8" fill={x.p ? rc(x.route) : '#90a4ae'} /><text y="3.5" text-anchor="middle" class="rt">{x.route}</text></g>}
              <text y={(x.track === 'II' || p.branch ? 28 : -22) + (x.kind === 'dwell' || x.kind === 'turn' ? 0 : 0)} text-anchor="middle" class={`tn ${x.p ? '' : 'np'}`}>{x.n ? (x.n >= 1000 ? x.n : `№${x.n}`) : ''}{x.kind === 'dwell' ? ' · на станции' : x.kind === 'turn' ? ` · оборот ${countdown(Math.max(0, x.until))}` : x.kind === 'wait' ? ` · ждёт ${countdown(Math.max(0, x.until))}` : ''}{!x.p ? ' · без пасс.' : ''}</text>
            </g>); })}
        </svg></div>}
      {dsc && <Card class="small line-card"><b>{dsc.who}</b>{dsc.route} · {dsc.pass}{m.track ? ` · ${TRACKS[m.track].title}` : ''}<div>{dsc.where}</div></Card>}
      <p class="muted small line-legend">Синий — с пассажирами; серый пунктир — без пассажиров (выход из депо, заезд, пустые рейсы). Число в кружке — номер маршрута, под поездом — номер поезда по ГПД.
        {!withOps && ' Номера маршрутов и поездов для этого типа дня: нет подтверждённых данных.'} Стоянка на станции ≈ {cfg.dwell} с. Время хода по ССВ и заходы в депо — требует сверки.</p>
    </div>
  );
}
