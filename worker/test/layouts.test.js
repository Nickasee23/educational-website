// Раскладки 2026, разрывные пары «3хх + 1хх», категории часов по полному интервалу, выслуга, сверхурочные авто
import { describe, it, expect } from 'vitest';
import { splitPairs, monthTotals, calcShift, pairLabel, tplMatches, variantsFor } from '../../web/src/lib/shifts-core.js';
import { computeMonth, seniorityOn, computeAdvance } from '../../web/src/lib/payroll.js';
import { layoutNotice } from '../../web/src/lib/layouts.js';
import { withHolidayModes } from '../../web/src/lib/workcal.js';

const sh = (date, code, segments, breaks = [], tabel) => ({ date, kind: 'shift', data: { code, segments, breaks, tabel_hours: tabel } });
const N307 = (d) => sh(d, '3_07', [{ start: '14:49', end: '23:13' }], [{ start: '15:52', end: '16:28', type: 'special', paid: true }], '8.4');
const M12P = (d) => sh(d, '12П', [{ start: '05:55', end: '09:31' }], [], '3.6');
const M101 = (d) => sh(d, '1_01', [{ start: '05:25', end: '08:55' }], [], '3.5');

describe('Разрывные пары', () => {
  it('3хх + 1хх на следующую дату — пара; иначе «ночь без ночи»', () => {
    const e = [N307('2026-12-01'), M12P('2026-12-02'), N307('2026-12-03'), { date: '2026-12-04', kind: 'dayoff', data: {} }, N307('2026-12-05'), sh('2026-12-06', '2_01', [{ start: '06:57', end: '15:30' }]), N307('2026-12-07'), N307('2026-12-08')];
    const p = splitPairs(e);
    expect(p.get('2026-12-01').role).toBe('night');
    expect(p.get('2026-12-02').role).toBe('morning');
    expect(p.has('2026-12-03')).toBe(false); expect(p.has('2026-12-05')).toBe(false); expect(p.has('2026-12-07')).toBe(false);
    expect(pairLabel('3_07', p.get('2026-12-01'))).toBe('Разрывная (ночь + утро)');
    expect(pairLabel('3_07', null)).toBe('Ночь без ночи');
    const t = monthTotals('2026-12', e, { splitAuto: true, fullSpan: true, evening: { start: '16:00', end: '22:00' } });
    expect(t.pairs).toBe(1); expect(t.nightNoNight).toBe(4);
    // доплата 30 %: все часы обеих частей (8 ч 24 мин + 3 ч 36 мин = 12 ч), «ночь без ночи» — без разрывных
    const split = t.days_list.reduce((s, d) => s + d.split, 0);
    expect(Math.round(split * 60)).toBe(8 * 60 + 24 + 3 * 60 + 36);
    expect(t.tabel).toBeCloseTo(8.4 * 5 + 3.6 + 8.55, 5); // 2_01 без «часов в табель» — по оплачиваемым минутам 8 ч 33 мин
  });
  it('ночь 31-го и утро 1-го следующего месяца — пара', () => {
    const p = splitPairs([N307('2026-12-31'), M101('2027-01-01')]);
    expect(p.get('2026-12-31').role).toBe('night');
  });
});

describe('Категории часов по полному интервалу (с подменами и отдыхами)', () => {
  it('неоплачиваемый перерыв входит в вечерние при fullSpan', () => {
    const t = { segments: [{ start: '15:00', end: '23:00' }], breaks: [{ start: '18:00', end: '19:00', paid: false }] };
    const ev = { start: '16:00', end: '22:00' };
    expect(calcShift('2026-12-01', t, { evening: ev }).evening).toBe(300);
    const r = calcShift('2026-12-01', t, { evening: ev, fullSpan: true });
    expect(r.evening).toBe(360); expect(r.night).toBe(60); expect(r.work).toBe(420);
  });
});

describe('Выслуга по формуле', () => {
  it('2 года — 12 %, ровно 25 — 24 % без пометки, свыше 25 — 25 %', () => {
    expect(seniorityOn({ seniority_start: '2024-10-01' }, '2026-12-15').pct).toBe(12);
    const x = seniorityOn({ seniority_start: '2001-12-15' }, '2026-12-15');
    expect(x.pct).toBe(24); expect(x.basis).not.toMatch(/сверить/);
    expect(seniorityOn({ seniority_start: '2001-12-14' }, '2026-12-15').pct).toBe(25);
    expect(seniorityOn({ seniority_start: '2000-01-01' }, '2026-12-15').pct).toBe(25);
  });
});

describe('Сверхурочные автоматически', () => {
  const base = { month: '2026-09', tariff: 60501, quarterNorm: 528, monthNorm: 176, days: [{ date: '2026-09-10', tabel: 100, night: 0, evening: 0, split: 0, holiday: 0 }], profile: {} };
  it('часы квартала → оплата и доплата С × ч × 1,12 каждая (как в квитке 2 502,54)', () => {
    const r = computeMonth({ ...base, overtime_auto: { hours: 6.5 } });
    const C = 60501 * 3 / 528;
    const l1 = r.lines.find((l) => l.code === '72.74'), l2 = r.lines.find((l) => l.code === '73.76');
    expect(l1.auto).toBe(true); expect(l1.amount).toBe(Math.round(C * 6.5 * 1.12 * 100) / 100); expect(l1.amount).toBe(2502.54); expect(l2.amount).toBe(l1.amount);
  });
  it('строка 7, вредность и выслуга — все табельные часы; сверхурочные отдельными строками (квиток сентября)', () => {
    const C = 60501 * 3 / 528;
    const r = computeMonth({ ...base, overtime_auto: { hours: 6.5 }, profile: { seniority_start: '2024-05-01' } });
    const l7 = r.lines.find((l) => l.code === '7');
    expect(l7.hours).toBe(100); expect(l7.overtime_excluded).toBeFalsy();
    expect(l7.amount).toBe(Math.round(C * 100 * 100) / 100);
    expect(r.lines.find((l) => l.code === '57').hours).toBe(100);
    expect(r.lines.find((l) => l.code === '49').hours).toBe(100);
    expect(r.lines.find((l) => l.code === '72.74').hours).toBe(6.5);
    // сентябрьский квиток: вид 7 = 115,60 ч → 39 738,16; вредность тоже по 115,60 (база премии 57 200,41);
    // вычесть 6,50 из вида 7 дало бы 37 503,74 — квитку не соответствует
    const S = { month: '2026-09', tariff: 60501, quarterNorm: 528, monthNorm: 176, override: { tabel: 115.6, night: 12.6, evening: 36, split: 71.2 }, profile: { seniority_start: '2024-05-01' }, confirmed: { overtime_hours: 6.5 } };
    const s = computeMonth(S);
    expect(s.lines.find((l) => l.code === '7').hours).toBe(115.6);
    expect(s.lines.find((l) => l.code === '7').amount).toBe(39738.16);
    expect(s.lines.find((l) => l.code === '57').hours).toBe(115.6);
    expect(s.lines.find((l) => l.code === '49').hours).toBe(115.6);
    expect(s.lines.find((l) => l.code === '49').amount).toBe(5941.42);
    expect(s.lines.find((l) => l.code === '49').hours_part).toBe(5340.81);
    expect(s.bonus.base).toBe(57200.41);
    expect(s.lines.filter((l) => l.code === '72.74' || l.code === '73.76').map((l) => l.amount)).toEqual([2502.54, 2502.54]);
  });
  it('суммы из квитка имеют приоритет; аванс без сверхурочных', () => {
    const r = computeMonth({ ...base, overtime_auto: { hours: 6.5 }, confirmed: { overtime: [2502.54, 2502.54], overtime_hours: 6.5 } });
    expect(r.lines.filter((l) => l.code.startsWith('7') && l.code.includes('.')).every((l) => l.confirmed)).toBe(true);
    const a = computeAdvance({ ...base, overtime_auto: { hours: 6.5 } });
    expect(a.lines.some((l) => l.code === '72.74')).toBe(false);
  });
});

describe('Срок действия раскладок', () => {
  it('до 31.12.2026 — надпись про 01.01.2027; после — предупреждение', () => {
    expect(layoutNotice({}, '2026-12-05').text).toMatch(/до 31\.12\.2026.*01\.01\.2027/);
    // дата «по» формальная: по умолчанию раскладки остаются включёнными; после кнопки «выключить» — предупреждение
    expect(layoutNotice({}, '2027-01-02').tone).toBe('info');
    expect(layoutNotice({}, '2027-01-02').text).toMatch(/остаются включёнными/);
    expect(layoutNotice({ layouts: { sets: [{ id: '2026', to: '2026-12-31', after_end: 'off' }] } }, '2027-01-02').tone).toBe('warn');
    const s = { layouts: { sets: [{ id: '2026', title: 'Раскладки 2026', to: '2026-12-31' }, { id: '2027', title: 'Раскладки 2027', from: '2027-01-01' }] } };
    expect(layoutNotice(s, '2026-12-05').text).toMatch(/С 01\.01\.2027 — Раскладки 2027/);
    expect(layoutNotice(s, '2027-02-01').set.id).toBe('2027');
  });
});

describe('Праздничные даты и раскладка конкретного дня', () => {
  const WD = { code: '2_01', days: ['weekday', 'mon', 'tue', 'wed', 'thu', 'fri'], layout_set: '2026', status: 'published' };
  const WE = { code: '2_01', days: ['weekend'], layout_set: '2026', status: 'published' };
  const hol = (cfg) => withHolidayModes(new Set(['2026-05-01', '2026-06-13']), cfg); // 1 мая — пятница, 13 июня — суббота
  it('по умолчанию праздник на будний день = раскладка выходного', () => {
    expect(tplMatches(WE, '2026-05-01', hol())).toBe(true);
    expect(tplMatches(WD, '2026-05-01', hol())).toBe(false);
    expect(tplMatches(WD, '2026-05-04', hol())).toBe(true); // обычный понедельник
    expect(tplMatches(WE, '2026-06-13', hol())).toBe(true);
  });
  it('отдельную дату можно переключить на будний вариант; по умолчанию — тоже можно', () => {
    const c = { default: 'weekend', by_date: { '2026-05-01': 'weekday' } };
    expect(tplMatches(WD, '2026-05-01', hol(c))).toBe(true); expect(tplMatches(WE, '2026-05-01', hol(c))).toBe(false);
    const d = { default: 'weekday', by_date: { '2026-06-13': 'weekend' } };
    expect(tplMatches(WD, '2026-05-01', hol(d))).toBe(true); expect(tplMatches(WE, '2026-06-13', hol(d))).toBe(true); expect(tplMatches(WD, '2026-06-13', hol(d))).toBe(false);
  });
  it('обычный Set без режима работает как раньше (праздник = выходной)', () => {
    expect(tplMatches(WE, '2026-05-01', new Set(['2026-05-01']))).toBe(true);
  });
  it('раскладка конкретного дня главнее общей, новый набор главнее прежнего', () => {
    const FRI = { code: '2_01', days: ['fri'], layout_set: '2026', status: 'published', name: 'пт' };
    expect(variantsFor([WD, FRI], '2_01', '2026-05-08', new Set()).map((t) => t.name)).toEqual(['пт']);
    expect(variantsFor([WD, FRI], '2_01', '2026-05-07', new Set())).toEqual([WD]);
    const N = { ...WD, layout_set: '2027', valid_from: '2027-01-01', name: 'new' };
    expect(variantsFor([WD, N], '2_01', '2027-01-12', new Set()).map((t) => t.name)).toEqual(['new']);
    expect(variantsFor([WD, N], '2_01', '2026-12-10', new Set()).includes(N)).toBe(false);
  });
});
