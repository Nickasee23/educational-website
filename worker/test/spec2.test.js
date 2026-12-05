// ТЗ-2 (PDF 05.12.2026): старший машинист 5 %, вечерние часы, праздник через полночь.
import { describe, it, expect } from 'vitest';
import { computeMonth, computeAdvance, seniorOn, hourlyRate } from '../../web/src/lib/payroll.js';
import { calcShift, monthTotals, fmtHM0 } from '../../web/src/lib/shifts-core.js';
import { EVENING_RULE, eveningRule, DEFAULT_PAY } from '../../web/src/lib/pay-core.js';

const BASE = { tariff: 50000, quarterNorm: 500 }; // С = 300 ₽/ч
const NIGHT = { start: '22:00', end: '06:00' };
const days = (list) => list.map(([date, tabel]) => ({ date, tabel, night: 0, evening: 0, split: 0, holiday: 0 }));
const senior = (r) => r.lines.find((l) => l.code === 'senior');

describe('старший машинист · 5 % (стр. 2)', () => {
  it('С = 300 ₽/ч', () => expect(hourlyRate(50000, 500)).toBe(300));
  const prof = { senior_history: [{ from: '2026-11-01' }] };
  it('декабрь 2026: вид 7 = 48 000, назначение есть → 0,00', () => {
    const r = computeMonth({ ...BASE, month: '2026-12', days: days([['2026-12-10', 160]]), profile: prof });
    expect(r.lines.find((l) => l.code === '7').amount).toBe(48000);
    expect(senior(r).amount).toBe(0);
  });
  it('январь 2027 весь месяц: 48 000 → 2 400,00', () => {
    const r = computeMonth({ ...BASE, month: '2027-01', days: days([['2027-01-10', 80], ['2027-01-20', 80]]), profile: prof });
    expect(senior(r).amount).toBe(2400);
  });
  it('неполный месяц (часы 30 000) → 1 500,00', () => {
    const r = computeMonth({ ...BASE, month: '2027-01', days: days([['2027-01-12', 100]]), profile: prof });
    expect(senior(r).amount).toBe(1500);
  });
  it('назначение с 16 января: из 48 000 на период приходится 21 000 → 1 050,00', () => {
    const p = { senior_history: [{ from: '2027-01-16' }] };
    const r = computeMonth({ ...BASE, month: '2027-01', days: days([['2027-01-05', 90], ['2027-01-20', 70]]), profile: p });
    expect(r.lines.find((l) => l.code === '7').amount).toBe(48000);
    expect(senior(r).base).toBe(21000);
    expect(senior(r).amount).toBe(1050);
  });
  it('дата окончания входит в период', () => {
    const p = { senior_history: [{ from: '2027-01-01', to: '2027-01-10' }] };
    expect(seniorOn(p, '2027-01-10')).toBe(true);
    expect(seniorOn(p, '2027-01-11')).toBe(false);
    expect(seniorOn(p, '2026-12-31')).toBe(false);
  });
  it('нет статуса → строки нет (0); вид 7 = 0 → 0', () => {
    expect(senior(computeMonth({ ...BASE, month: '2027-01', days: days([['2027-01-10', 160]]), profile: {} }))).toBeUndefined();
    expect(senior(computeMonth({ ...BASE, month: '2027-01', days: [], profile: prof })).amount).toBe(0);
  });
  it('ночь 31.12 → 01.01 делится по местной полуночи: надбавка только за часы после 00:00', () => {
    const e = [{ date: '2026-12-31', kind: 'shift', data: { segments: [{ start: '22:00', end: '06:00' }], breaks: [], tabel_manual: 8 } }];
    const t = monthTotals('2026-12', e, { night: NIGHT, evening: EVENING_RULE, holidays: new Set(), fullSpan: true });
    const r = computeMonth({ ...BASE, month: '2026-12', days: t.days_list, parts: t.tabelParts, profile: prof });
    expect(r.lines.find((l) => l.code === '7').amount).toBe(2400);
    expect(senior(r).hours).toBe(6);
    expect(senior(r).amount).toBe(90); // 300 × 6 × 5 %
  });
  it('по умолчанию надбавка не входит никуда: ни в премию, ни в РК, ни в аванс; тумблеры включают каждую базу отдельно', () => {
    const inp = { ...BASE, month: '2027-01', days: days([['2027-01-10', 160]]), profile: prof };
    const r = computeMonth(inp), r0 = computeMonth({ ...inp, profile: {} });
    expect(r.bonus.base).toBe(r0.bonus.base); expect(r.district.base).toBe(r0.district.base);
    expect(computeAdvance(inp).lines.some((l) => l.code === 'senior')).toBe(false);
    const rb = computeMonth({ ...inp, senior_in: { bonus: true } });
    expect(Math.round((rb.bonus.base - r0.bonus.base) * 100) / 100).toBe(2400); expect(Math.round((rb.district.base - r0.district.base) * 100) / 100).toBe(960); // РК берётся и с премии (40 % от 2 400)
    const rd = computeMonth({ ...inp, senior_in: { district: true } });
    expect(Math.round((rd.district.base - r0.district.base) * 100) / 100).toBe(2400); expect(rd.bonus.base).toBe(r0.bonus.base);
    expect(computeAdvance({ ...inp, senior_in: { advance: true } }).lines.some((l) => l.code === 'senior')).toBe(true);
  });
});

describe('НДФЛ нарастающим итогом', () => {
  const SEP = { month: '2026-09', tariff: 60501, quarterNorm: 511, monthNorm: 176 };
  it('налог = округление(доход года × 13 %) − удержано ранее; сумма совпадает с расчётом по месяцу, если прошлые месяцы округлены так же', () => {
    const d = days([['2026-09-10', 100]]);
    const m = computeMonth({ ...SEP, days: d }), y = computeMonth({ ...SEP, days: d, ytd: { income_prev: 400004, ndfl_prev: 52001 } });
    expect(y.withholding.ndfl_method).toBe('ytd');
    expect(y.withholding.ndfl).toBe(Math.round((400004 + m.accrued) * 0.13) - 52001);
    expect(Math.abs(y.withholding.ndfl - m.withholding.ndfl)).toBeLessThanOrEqual(1);
  });
  it('январь — с нуля; без данных прошлых месяцев — расчёт по месяцу', () => {
    expect(computeMonth({ ...SEP, month: '2027-01', days: days([['2027-01-10', 100]]) }).withholding.ndfl_method).toBe('ytd');
    expect(computeMonth({ ...SEP, days: days([['2026-09-10', 100]]) }).withholding.ndfl_method).toBe('month');
  });
});

describe('вечерние часы (стр. 3)', () => {
  it('правило по умолчанию 16:00–22:00, 20 %, × 1,12; пустая настройка → то же правило', () => {
    expect(DEFAULT_PAY.evening).toEqual(EVENING_RULE);
    expect(eveningRule({ evening: null })).toEqual(EVENING_RULE);
    expect(EVENING_RULE).toMatchObject({ start: '16:00', end: '22:00', pct: 20, k: 1.12 });
  });
  it('ставка 300, смена 15:50–22:10 → вечерние 6 ч = 403,20 ₽; ночные 10 мин = 19,60 ₽; смена и месяц совпадают', () => {
    const tpl = { segments: [{ start: '15:50', end: '22:10' }], breaks: [], tabel_manual: 6.333 };
    const one = calcShift('2027-03-03', tpl, { night: NIGHT, evening: EVENING_RULE });
    expect(one.evening).toBe(360);
    expect(one.night).toBe(10);
    const t = monthTotals('2027-03', [{ date: '2027-03-03', kind: 'shift', data: tpl }], { night: NIGHT, evening: EVENING_RULE, holidays: new Set(), fullSpan: true });
    expect(t.evening).toBe(one.evening);
    const r = computeMonth({ ...BASE, month: '2027-03', days: t.days_list });
    expect(r.lines.find((l) => l.code === '90').amount).toBe(403.2);
    expect(r.lines.find((l) => l.code === '26').amount).toBe(19.6);
  });
  it('ноль вечерних показывается как «0 ч 00 мин»', () => expect(fmtHM0(0)).toBe('0 ч 00 мин'));
});

describe('праздник через полночь (стр. 4)', () => {
  it('смена 23:00–02:00, праздник во вторые сутки → вид 13 за 2 ч', () => {
    const r = calcShift('2027-01-06', { segments: [{ start: '23:00', end: '02:00' }], breaks: [] }, { night: NIGHT, evening: EVENING_RULE, holidays: new Set(['2027-01-07']) });
    expect(r.holiday).toBe(120);
  });
});

describe('ручные праздники и отсутствия (стр. 4)', () => {
  it('ручная отметка главного администратора добавляет и снимает праздник; без отметки — результат источника', async () => {
    const { holidaySet } = await import('../../web/src/lib/workcal.js');
    const s = holidaySet({ overrides: { '2027-03-03': { on: true, name: 'Тестовый' }, '2027-05-09': { on: false } } }, [2027]);
    expect(s.has('2027-03-03')).toBe(true); expect(s.names.get('2027-03-03')).toBe('Тестовый');
    expect(s.has('2027-05-09')).toBe(false);
    expect(holidaySet({}, [2027]).has('2027-05-09')).toBe(true);
  });
  it('отсутствие не даёт часов и считается по видам', () => {
    const t = monthTotals('2027-03', [{ date: '2027-03-01', kind: 'dayoff', data: { absence: 'vacation', title: 'Ежегодный отпуск' } }, { date: '2027-03-02', kind: 'dayoff', data: { absence: 'vacation', title: 'Ежегодный отпуск' } }], { night: NIGHT, evening: EVENING_RULE, holidays: new Set() });
    expect(t.tabel).toBe(0); expect(t.evening).toBe(0); expect(t.absences.vacation.n).toBe(2);
  });
});

describe('снятая «баранка» (стр. 5)', () => {
  it('две баранки в строке работы: снята вторая → номер 2; номер из ведомости важнее; конфликт исполнителей — «Требует сверки»', async () => {
    const { baranki, removedByOp } = await import('../../web/src/lib/sheets-core.js');
    const ops = [{ i: 0, type: 'pz', start: '08:00', end: '08:10' }, { i: 1, type: 'work', start: '08:10', end: '09:50', baranki: 2 }];
    const sheets = [{ id: 1, title: 'Чкаловская I', track: 'I', day_type: 'weekday', rows: [{ route: '5', time: '9:20', plan: '2.06', actual: '2.02' }] },
      { id: 2, title: 'Чкаловская I (копия)', track: 'I', day_type: 'weekday', rows: [{ route: '5', time: '9:20', plan: '2.06', actual: '2.03' }] }];
    const b = baranki(sheets, '2.06', 'weekday');
    expect(b.removed.length).toBe(2); expect(b.removed[0].conflict).toBe(true);
    const r = removedByOp(ops, [b.removed[0]]);
    expect(r.map.get(1)[0].n).toBe(2);
    const r2 = removedByOp(ops, [{ ...b.removed[0], lap: 1 }]);
    expect(r2.map.get(1)[0].n).toBe(1);
    expect(removedByOp(ops, [{ ...b.removed[0], time: '12:00' }]).loose.length).toBe(1);
  });
});

describe('сверка с листком: построчная разница и подсказки', () => {
  it('разница 1 ₽ по НДФЛ → подсказка про округление/нарастающий итог; множитель 1,12; нет расхождений — пусто', async () => {
    const { slipDiff } = await import('../../web/src/lib/payroll.js');
    const R = computeMonth({ ...BASE, month: '2026-09', days: days([['2026-09-10', 100]]) });
    expect(slipDiff(R, {}).diffs.length).toBe(0);
    const s1 = slipDiff(R, { ndfl: R.withholding.ndfl_calc - 1 });
    expect(s1.diffs[0].code).toBe('ndfl'); expect(s1.hints[0]).toMatch(/1 ₽/);
    const s2 = slipDiff(R, { q_26: 100 }); expect(s2.diffs.length).toBe(1); expect(s2.hints[0]).toMatch(/нет, а в листке есть/);
    const l7 = R.lines.find((l) => l.code === '7');
    const s3 = slipDiff(R, { q_7: Math.round(l7.amount * 1.12 * 100) / 100 }); expect(s3.hints[0]).toMatch(/1,12/);
  });
});
