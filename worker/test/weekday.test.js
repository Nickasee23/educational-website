// Будни по ГПД и таблице станции: точное совпадение с расшифровкой, нумерация поездов, оперативная модель, депо.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildOps, toData } from '../seed/schedule/ops.mjs';
import { tripAt, hms, sourceNote, expandSchedule } from '../../web/src/lib/schedule-core.js';
import { opsAt, depotCount } from '../../web/src/lib/schedule-ops.js';
const inp = JSON.parse(readFileSync(new URL('../seed/schedule/weekday_gpd.json', import.meta.url), 'utf8'));
const res = buildOps(inp), d = toData(res, inp);
const data = expandSchedule({ days: { weekday: { derive: true, I: { kos: d.I.kos }, II: { bot: d.II.bot }, ops: d.ops } }, status: { weekday: 'gpd_derived' } });
const T = (h, m, s = 0) => h * 3600 + m * 60 + s;
const TRANSCRIPT = { 5: [49, 57], 6: [5, 13, 21, 28, 35, 40, 45, 50, 54, 58], 7: [2, 7, 11, 16, 20, 25, 29, 34, 38, 43, 47, 52, 56], 8: [1, 5, 10, 14, 19, 23, 28, 32, 37, 41, 46, 50, 55, 59], 9: [4, 9, 14, 19, 24, 30, 36, 42, 48, 54], 10: [0, 6, 12, 18, 24, 30, 36, 43, 50, 58], 16: [5, 11, 17, 22, 27, 32, 38, 43, 48, 53, 57], 17: [2, 6, 11, 15, 20, 24, 29, 33, 38, 42, 47, 51, 56], 18: [0, 5, 9, 14, 18, 23, 27, 32, 37, 42, 47, 52, 57], 19: [2, 8, 14, 20, 26, 33, 40, 47, 54], 20: [1, 8, 15, 22, 29, 38, 49], 21: [0, 11, 22, 33, 44, 55], 22: [6, 17, 28, 39, 50], 23: [1, 12, 23, 35, 48], 24: [2] };
describe('будни: Космонавтов → Ботаническая', () => {
  it('совпадает с расшифровкой таблицы станции построчно', () => {
    for (let h = 11; h <= 15; h++) TRANSCRIPT[h] = [5, 13, 20, 28, 35, 43, 50, 58];
    const want = Object.keys(TRANSCRIPT).map(Number).sort((a, b) => a - b).flatMap((h) => TRANSCRIPT[h].map((m) => T(h, m)));
    expect(d.I.kos).toEqual(want);
    expect(want.length).toBe(169);
  });
  it('нет замечаний автосверки; цепочки станций возрастают', () => {
    expect(res.warnings).toEqual([]);
    for (const tr of ['I', 'II']) for (const [id, l] of Object.entries(d[tr])) for (let i = 1; i < l.length; i++) expect(l[i]).toBeGreaterThan(l[i - 1]);
  });
  it('восстановление станций на клиенте совпадает с полным расчётом сборщика', () => {
    for (const tr of ['I', 'II']) for (const [id, l] of Object.entries(d[tr])) { if (id === 'bot' && tr === 'I') continue; expect(data.days.weekday[tr][id]).toEqual(l); }
  });
  it('перегоны: Чкаловская I = Космонавтов + 16:40, II-путь с Ботанической', () => {
    expect(d.I.chk[0] - d.I.kos[0]).toBe(1000);
    expect(d.II.kos).toBeUndefined();
    expect(d.II.bot.length).toBe(170);
  });
});
describe('номера поездов и маршруты', () => {
  const trips = d.ops.trips, by = (n) => trips.find((x) => x[0] === n);
  it('нечётные — I путь, чётные — II; нумерация по порядку отправлений', () => {
    expect(by(1)).toEqual([1, 6, 1, 0, T(5, 49), 1140]); expect(by(3)[4]).toBe(T(5, 57));
    expect(by(135)[4]).toBe(T(12, 5)); expect(by(134)[4]).toBe(T(12, 5)); // якоря с фото ГПД
    expect(by(336)[4]).toBe(T(23, 47)); expect(by(340)[4]).toBe(T(24, 10));
  });
  it('4-значные номера — пустые рейсы без пассажиров', () => {
    expect(by(5101)[2]).toBe(0); expect(by(5103)[2]).toBe(0); expect(by(5102)[2]).toBe(0);
    expect(trips.filter((x) => x[2] === 0).length).toBe(3);
  });
  it('маршрут и поезд по станционному отправлению', () => {
    expect(tripAt(data, 'weekday', 'I', 'kos', T(12, 5))).toEqual({ n: 135, r: 10, p: 1 });
    expect(tripAt(data, 'weekday', 'I', 'dinamo', T(12, 5) + 570)).toEqual({ n: 135, r: 10, p: 1 });
    expect(tripAt(data, 'weekday', 'I', 'kos', T(12, 6))).toBeNull();
  });
});
describe('модель линии и депо', () => {
  it('в депо 11 в начале и конце суток; днём 6 поездов на линии', () => {
    expect(depotCount(d.ops, T(5, 0))).toBe(11); expect(depotCount(d.ops, T(30, 0))).toBe(11);
    expect(depotCount(d.ops, T(12, 0))).toBe(5); expect(opsAt(d.ops, T(12, 0)).filter((m) => m.kind !== 'branch').length).toBe(6);
  });
  it('депо редактируется: старт 11 → 14', () => { expect(depotCount(d.ops, T(5, 0), 14)).toBe(14); });
  it('не больше 11 поездов, нет «потерянных» состояний на линии с 05:30 до 00:40', () => {
    let mx = 0; for (let s = T(5, 30); s < T(24, 40); s += 30) { const m = opsAt(d.ops, s); mx = Math.max(mx, m.length); expect(m.length).toBeGreaterThan(0); }
    expect(mx).toBeLessThanOrEqual(11);
  });
  it('стоянка на станции — по настройке (30 с по умолчанию), оборот и ССВ различимы', () => {
    const k = opsAt(d.ops, T(5, 25)); expect(k.some((m) => m.kind === 'branch' && m.n === 5101 && !m.p)).toBe(true);
    const o = opsAt(d.ops, T(5, 53)); expect(o.find((m) => m.kind === 'turn')?.until).toBe(T(5, 56) - T(5, 53));
    const dw = (cfg) => { let n = 0; for (let s = T(12, 0); s < T(13, 0); s++) n += opsAt(d.ops, s, cfg).filter((m) => m.kind === 'dwell').length; return n; };
    expect(dw({ depot_start: 11, dwell: 60 })).toBeGreaterThan(dw({ depot_start: 11, dwell: 30 }));
  });
  it('пометка источника для будней', () => {
    expect(sourceNote(data, 'weekday', 'I', 'kos')).toMatch(/Официальная/); expect(sourceNote(data, 'weekday', 'II', 'dinamo')).toMatch(/сверки/);
    expect(hms(T(12, 5))).toBe('12:05:00');
  });
});
