// Оперативная модель линии по ГПД (грузится только вместе со схемой «Поезда на линии»).
import { STATIONS, OFFSETS, DWELL, CFG_DEFAULT } from './schedule-core.js';
// ---------- Оперативная модель по ГПД: маршруты (один поезд на маршрут), номера поездов, обороты, ССВ и депо ----------
const SEQ = { I: ['kos', 'uralmash', 'mash', 'uralskaya', 'dinamo', 'p1905', 'geol', 'chk'], II: ['bot', 'chk', 'geol', 'p1905', 'dinamo', 'uralskaya', 'mash', 'uralmash'] };
const modelCache = new WeakMap();
/** Модель маршрутов: для каждого маршрута — список сегментов {a,b,kind,...} по времени */
export function opsModel(ops) {
  if (!ops) return null;
  if (modelCache.has(ops)) return modelCache.get(ops);
  const ex = ops.depot?.exit_sec ?? 540, en = ops.depot?.entry_sec ?? 450;
  const byR = new Map();
  const add = (r, e) => (byR.get(r) || byR.set(r, []).get(r)).push(e);
  for (const [n, r, p, k, t, dur] of ops.trips) add(r, { k: 'trip', key: t, t, n, p, tr: k ? 'II' : 'I', dur });
  for (const [t, r, kos] of ops.depot?.exits || []) add(r, { k: 'exit', key: t, t, kos });
  for (const [t, r, leave] of ops.depot?.entries || []) add(r, { k: 'entry', key: leave, depot: t });
  const segs = new Map();
  for (const [r, list] of byR) {
    list.sort((a, b) => a.key - b.key);
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const e = list[i], nx = list[i + 1];
      if (e.k === 'exit') {
        const nt = list.slice(i + 1).find((x) => x.k === 'trip');
        out.push({ a: e.t, b: e.t + ex, kind: 'branch', dir: 'out', n: nt?.n, p: 0 });
        if (nt && nt.t > e.t + ex) out.push({ a: e.t + ex, b: nt.t, kind: 'wait', st: 'kos', n: nt.n, next: nt.t, p: nt.p });
      } else if (e.k === 'trip') {
        out.push({ a: e.t, b: e.t + e.dur, kind: 'trip', tr: e.tr, n: e.n, p: e.p, t: e.t, dur: e.dur });
        const end = e.t + e.dur, term = e.tr === 'I' ? 'bot' : 'kos';
        if (nx?.k === 'trip') out.push({ a: end, b: nx.t, kind: 'turn', st: term, n: nx.n, p: nx.p, next: nx.t, tr: nx.tr });
        else if (nx?.k === 'entry') {
          const lv = Math.max(nx.key, end);
          if (lv > end) out.push({ a: end, b: lv, kind: 'wait', st: 'kos', n: e.n, p: 0, next: lv, toDepot: true });
          out.push({ a: lv, b: nx.depot, kind: 'branch', dir: 'in', n: e.n, p: 0 });
        }
      }
    }
    segs.set(r, out);
  }
  const m = { segs, ex, en };
  modelCache.set(ops, m); return m;
}
const stIdx = (id) => STATIONS.findIndex((s) => s.id === id);
/** Положение поезда на нитке рейса (индекс станции 0 = Космонавтов … 8 = Ботаническая, дробный) */
export function tripState(seg, sec, dwell) {
  const seq = SEQ[seg.tr], off = OFFSETS[seg.tr], t = seg.t;
  const dep = seq.map((id) => t + off[id] - 0), nst = seq.length;
  for (let i = 0; i < nst; i++) {
    const nextId = i + 1 < nst ? seq[i + 1] : (seg.tr === 'I' ? 'bot' : 'kos');
    const arr = i + 1 < nst ? dep[i + 1] - dwell : t + seg.dur;
    if (sec >= dep[i] && sec < arr) { const f = (sec - dep[i]) / Math.max(1, arr - dep[i]); const p0 = stIdx(seq[i]), p1 = stIdx(nextId); return { kind: 'run', pos: p0 + (p1 - p0) * f, from: seq[i], to: nextId, dep: dep[i], arr }; }
    if (i + 1 < nst && sec >= arr && sec < dep[i + 1]) return { kind: 'dwell', pos: stIdx(nextId), st: nextId, dep: dep[i + 1] };
  }
  if (sec >= t + seg.dur) return { kind: 'dwell', pos: stIdx(seg.tr === 'I' ? 'bot' : 'kos'), st: seg.tr === 'I' ? 'bot' : 'kos', dep: null };
  return null;
}
/** Маркеры на момент sec (операционные сутки): поезда на линии, на оборотах, на ССВ + число в депо */
export function opsAt(ops, sec, cfg = CFG_DEFAULT) {
  const m = opsModel(ops); if (!m) return null;
  const dwell = cfg.dwell ?? DWELL, out = [];
  for (const [r, segs] of m.segs) {
    const sg = segs.find((x) => sec >= x.a && sec < x.b); if (!sg) continue;
    const base = { id: `r${r}`, route: r, n: sg.n, p: sg.p };
    if (sg.kind === 'trip') { const st = tripState(sg, sec, dwell); if (st) out.push({ ...base, track: sg.tr, ...st, kind: st.kind }); }
    else if (sg.kind === 'turn') out.push({ ...base, kind: 'turn', st: sg.st, pos: stIdx(sg.st), next: sg.next, until: sg.next - sec, track: sg.tr });
    else if (sg.kind === 'wait') out.push({ ...base, kind: 'wait', st: sg.st, pos: 0, next: sg.next, until: sg.next - sec, toDepot: !!sg.toDepot });
    else if (sg.kind === 'branch') out.push({ ...base, kind: 'branch', dir: sg.dir, frac: (sec - sg.a) / (sg.b - sg.a), left: sg.b - sec });
  }
  return out;
}
/** Поездов в депо: старт − выходы + заходы (по времени пребывания в депо) */
export function depotCount(ops, sec, start = CFG_DEFAULT.depot_start) {
  let n = start;
  for (const [t] of ops?.depot?.exits || []) if (t <= sec) n--;
  for (const [t] of ops?.depot?.entries || []) if (t <= sec) n++;
  return n;
}

