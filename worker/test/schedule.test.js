// ТЗ-2: расписание — секунды, ближайшее отправление, конечные, ночное окно, нитки и обороты.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { SECONDS, nextDep, hms, countdown, dayTypeOf, ekb, listFor, hourBlocks, buildTrips, trainsAt } from '../../web/src/lib/schedule-core.js';
const { data } = JSON.parse(readFileSync(new URL('../seed/schedule/schedule_v1.json', import.meta.url), 'utf8'));
const at = (date, time) => Date.parse(`${date}T${time}+05:00`);
const SAT = '2026-12-05';

describe('справочник секунд (стр. 6)', () => {
  it('18 значений «станция + путь» как в ТЗ', () => {
    expect(Object.values(SECONDS.I)).toEqual([0, 20, 20, 40, 30, 20, 10, 40, 0]);
    expect(['kos', 'uralmash', 'mash', 'uralskaya', 'dinamo', 'p1905', 'geol', 'chk', 'bot'].map((s) => SECONDS.II[s])).toEqual([0, 0, 0, 30, 30, 40, 50, 40, 0]);
  });
  it('карточка М6: I путь 09:54:00 … 10:10:40, II путь 10:17:00 … 10:34:00 есть в расписании выходного дня', () => {
    const I = ['kos', 'uralmash', 'mash', 'uralskaya', 'dinamo', 'p1905', 'geol', 'chk'].map((s) => data.days.weekend.I[s].map(hms));
    ['09:54:00', '09:56:20', '09:58:20', '10:01:40', '10:03:30', '10:05:20', '10:07:10', '10:10:40'].forEach((t, i) => expect(I[i]).toContain(t));
    const II = ['bot', 'chk', 'geol', 'p1905', 'dinamo', 'uralskaya', 'mash', 'uralmash'].map((s) => data.days.weekend.II[s].map(hms));
    ['10:17:00', '10:19:40', '10:22:50', '10:24:40', '10:26:30', '10:28:30', '10:32:00', '10:34:00'].forEach((t, i) => expect(II[i]).toContain(t));
  });
});

describe('ближайшее отправление (стр. 9)', () => {
  it('Динамо I путь 10:03:30: в 10:02:20 — 01:10; в 10:03:30 — 00:00; через секунду — следующий рейс', () => {
    let r = nextDep(data, {}, at(SAT, '10:02:20'), 'I', 'dinamo');
    expect(hms(r.sec)).toBe('10:03:30'); expect(countdown(r.wait)).toBe('01:10');
    r = nextDep(data, {}, at(SAT, '10:03:30'), 'I', 'dinamo');
    expect(r.wait).toBe(0); expect(countdown(r.wait)).toBe('00:00');
    r = nextDep(data, {}, at(SAT, '10:03:31'), 'I', 'dinamo');
    expect(r.sec).toBeGreaterThan(10 * 3600 + 3 * 60 + 30);
  });
  it('конечная: прибытие на Ботаническую по I пути — не отправление', () => {
    expect(nextDep(data, {}, at(SAT, '10:00:00'), 'I', 'bot').status).toBe('terminal');
    expect(nextDep(data, {}, at(SAT, '10:00:00'), 'II', 'kos').status).toBe('terminal');
    expect(listFor(data, 'weekend', 'I', 'bot')).toEqual([]);
  });
  it('после полуночи — рейсы прошлых суток; потом «Движение завершено» и первый рейс', () => {
    const r = nextDep(data, {}, at('2026-12-06', '00:00:30'), 'I', 'kos');
    expect(r.status).toBe('next'); expect(r.opDate).toBe(SAT);
    const f = nextDep(data, {}, at('2026-12-06', '01:00:00'), 'I', 'kos');
    expect(f.status).toBe('finished'); expect(hms(f.next.sec)).toBe('05:49:00');
  });
  it('будни без подтверждённых данных — «Нет данных»; назначение типа дня на дату важнее правила', () => {
    expect(nextDep(data, {}, at('2026-12-07', '10:00:00'), 'I', 'kos').status).toBe('nodata');
    expect(nextDep(data, { '2026-12-07': 'weekend' }, at('2026-12-07', '10:00:00'), 'I', 'kos').status).toBe('next');
    expect(dayTypeOf('2027-01-01')).toBe('weekday'); // праздник по зарплате сам по себе тип графика не меняет
    expect(ekb(at(SAT, '23:59:59')).sec).toBe(86399);
  });
  it('часовые блоки: после полуночи — часы 24+, пустой час — пустой блок', () => {
    const b = hourBlocks(data.days.weekend.I.kos);
    expect(b[0].hour).toBe(5); expect(b[b.length - 1].hour).toBe(24);
  });
});

describe('поезда на линии (стр. 10)', () => {
  const trips = buildTrips(data, 'weekend');
  it('каждое отправление — ровно в одной нитке', () => {
    const n = trips.reduce((s, t) => s + t.ev.length, 0);
    const src = Object.values(data.days.weekend.I).concat(Object.values(data.days.weekend.II)).reduce((s, l) => s + l.length, 0);
    expect(n).toBe(src);
  });
  it('М6: в 10:03:00 поезд стоит на Динамо (стоянка ориентировочно 30 с), в 10:15 — на обороте на Ботанической', () => {
    const m = trainsAt(trips, 10 * 3600 + 3 * 60 + 10);
    expect(m.some((x) => x.kind === 'dwell' && x.st === 'dinamo' && x.track === 'I')).toBe(true);
    const t = trainsAt(trips, 10 * 3600 + 15 * 60);
    expect(t.some((x) => x.kind === 'turn' && x.st === 'bot')).toBe(true);
    expect(new Set(t.map((x) => x.id)).size).toBe(t.length);
  });
});
