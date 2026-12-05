import { describe, it, expect } from 'vitest';
import { calcShift, monthTotals, checkOps, variantsFor, toMin } from '../../web/src/lib/shifts-core.js';
import { computePay, parse, evaluate, DEFAULT_PAY } from '../../web/src/lib/pay-core.js';
import { parseFeed } from '../src/widgets.js';
import { predict } from '../src/forecast-core.js';

describe('смены: контрольный пример ТЗ (стр. 6)', () => {
  const tpl = { segments: [{ start: '21:00', end: '07:00' }], breaks: [{ start: '02:00', end: '02:30', paid: false }] };
  const r = calcShift('2026-11-30', tpl, {});
  it('9 ч 30 мин работы, 7 ч 30 мин ночью', () => { expect(r.work).toBe(570); expect(r.night).toBe(450); });
  it('ноябрь 3:00 (2:00 ночью), декабрь 6:30 (5:30 ночью)', () => {
    expect(r.months['2026-11']).toMatchObject({ work: 180, night: 120 });
    expect(r.months['2026-12']).toMatchObject({ work: 390, night: 330 });
  });
  it('месячные итоги делят смену по границе месяца', () => {
    const e = [{ date: '2026-11-30', kind: 'shift', data: tpl }];
    expect(monthTotals('2026-11', e).work).toBe(180);
    expect(monthTotals('2026-12', e).night).toBe(330);
    expect(monthTotals('2026-11', e).preliminary).toBe(true);
  });
});
describe('смены: прочее', () => {
  it('«2 02» 08:00–16:00 при нормативе 8,5 ч — расхождение 30 мин', () => {
    const r = calcShift('2026-12-01', { code: '2 02', segments: [{ start: '08:00', end: '16:00' }], norm_paid_min: 510 }, {});
    expect(r.paid).toBe(480); expect(r.normDiff).toBe(30); expect(r.issues.join(' ')).toMatch(/расхождение/);
  });
  it('документированная поправка закрывает расхождение', () => {
    const r = calcShift('2026-12-01', { segments: [{ start: '08:00', end: '16:00' }], extra: [{ min: 30, reason: 'приёмка' }], norm_paid_min: 510 }, {});
    expect(r.normDiff).toBe(0);
  });
  it('разделённая смена: два отрезка и разрыв', () => {
    const r = calcShift('2026-12-04', { segments: [{ start: '16:10', end: '00:40' }, { start: '04:46', end: '08:16' }] }, {});
    expect(r.work).toBe(510 + 210); expect(r.gapMin).toBe(246);
  });
  it('пересекающиеся отрезки не удваивают часы', () => {
    const r = calcShift('2026-12-01', { segments: [{ start: '08:00', end: '12:00' }, { start: '11:00', end: '13:00' }] }, {});
    expect(r.work).toBe(300); expect(r.issues.join(' ')).toMatch(/пересекаются/);
  });
  it('праздничная дата учитывается отдельно, час остаётся одним рабочим часом', () => {
    const r = calcShift('2026-12-31', { segments: [{ start: '20:00', end: '04:00' }] }, { holidays: new Set(['2027-01-01']) });
    expect(r.work).toBe(480); expect(r.holiday).toBe(240); expect(r.night).toBe(360);
  });
  it('выбор варианта кода по дате: раскладка конкретного дня главнее общей', () => {
    const T = [{ id: 1, code: '33П', days: ['fri'] }, { id: 2, code: '33П', days: ['weekday'] }, { id: 3, code: '33П', days: ['sat'] }];
    expect(variantsFor(T, '33П', '2026-12-04').map((x) => x.id)).toEqual([1]);
    expect(variantsFor(T, '33П', '2026-12-05').map((x) => x.id)).toEqual([3]);
  });
  it('разъяснение 35П: 7:55 по строкам, следующая дата после полуночи', () => {
    const ops = [['16:28', '16:45'], ['16:45', '16:55'], ['16:55', '23:56'], ['23:56', '00:23']].map(([start, end]) => ({ start, end }));
    const c = checkOps(ops);
    expect(c.span).toBe(475); expect(c.rows[3].min).toBe(27); expect(c.issues.length).toBe(0);
  });
  it('код как текст сохраняет ведущие нули', () => { expect(toMin('08:00')).toBe(480); });
});
describe('зарплата: контрольные расчёты ТЗ (стр. 8)', () => {
  it('400 × 7,5 × 0,20 = 600', () => {
    const r = computePay([{ key: 'night', formula: 'rate_hour * hours_night * night_pct / 100' }], { rate_hour: 400, hours_night: 7.5, night_pct: 20 }, '2026-12');
    expect(r.rows[0].amount).toBe(600);
  });
  it('50 000 × 5 % = 2 500', () => {
    const r = computePay([{ key: 'class', formula: 'seniority_base * class_pct / 100' }], { seniority_base: 50000, class_pct: 5 }, '2026-12');
    expect(r.total).toBe(2500);
  });
  it('десятичная запятая, проценты, шкала, условие', () => {
    expect(evaluate(parse('7,5 * 2'), {})).toBe(15);
    expect(evaluate(parse('1000 * 5%'), {})).toBe(50);
    expect(evaluate(parse('scale(x; 1; 10; 3; 20)'), { x: 4 })).toBe(20);
    expect(evaluate(parse('if(x > 2; 1; 0)'), { x: 3 })).toBe(1);
  });
  it('деление на ноль, цикл и недостающие данные — причина, не ноль', () => {
    const r = computePay([{ key: 'a', formula: 'b + 1' }, { key: 'b', formula: 'a + 1' }, { key: 'c', formula: '1 / 0' }, { key: 'd', formula: 'rate_hour * 2' }], { rate_hour: null }, '2026-12');
    expect(r.rows.find((x) => x.key === 'a').error).toMatch(/Циклическая/);
    expect(r.rows.find((x) => x.key === 'c').error).toMatch(/ноль/);
    expect(r.rows.find((x) => x.key === 'd').error).toMatch(/Не задано/);
    expect(r.incomplete).toBe(true);
  });
  it('вечерняя доплата — единое правило ТЗ-2: С × вечерние ч × 20 % × 1,12 (сообщения «не настроено» больше нет)', () => {
    const r = computePay(DEFAULT_PAY.lines, { rate_hour: 400, hours_paid: 160, hours_night: 7.5, night_pct: 20, hours_evening: 10, evening_pct: 20, hours_holiday: 0 }, '2026-12');
    expect(r.rows.find((x) => x.key === 'evening').error).toBeNull();
    expect(r.rows.find((x) => x.key === 'evening').amount).toBe(896);
    expect(r.rows.find((x) => x.key === 'night').amount).toBe(600);
  });
});
describe('внешние данные', () => {
  it('RSS: заголовок, ссылка, дата', () => {
    const x = parseFeed('<rss><channel><item><title><![CDATA[Новость &amp; город]]></title><link>https://e.ru/1</link><pubDate>Sun, 29 Nov 2026 10:00:00 +0500</pubDate></item></channel></rss>');
    expect(x[0]).toMatchObject({ title: 'Новость & город', link: 'https://e.ru/1' });
  });
  it('прогноз: явный фаворит и «нет явного фаворита»', () => {
    const strong = { season: { ppg: 2.2, gdpg: 1.0, n: 15 }, last5: { ppg: 2.4, gdpg: 1.2, n: 5 }, venue: { ppg: 2.5, gdpg: 1.4, n: 7 } };
    const weak = { season: { ppg: 0.8, gdpg: -0.8, n: 15 }, last5: { ppg: 0.6, gdpg: -1, n: 5 }, venue: { ppg: 0.7, gdpg: -0.9, n: 8 } };
    expect(predict(strong, weak).outcome).toBe('home');
    expect(predict(strong, strong).outcome).toBe('none');
    expect(predict({ season: { n: 1 } }, weak).outcome).toBe('nodata');
  });
});

// ===== Тестирование: сопоставление, варианты с изображениями, ручная длительность (ТЗ 29.11) =====
import { grade as g2, publicBody as pb2, validateQuestion as vq2, attemptDeadline as ad2 } from '../src/grading.js';
describe('t22 вопросы', () => {
  const body = { text: 'Сопоставьте', pairs: [{ left: 'ГД', right: 'Горячий резерв' }, { left: 'ПЗ', right: 'Занятия' }, { left: 'РЛ', right: 'Резерв ЛП' }] };
  it('сопоставление: всё верно / частично / публичное тело без ключа', () => {
    expect(g2('match', body, [0, 1, 2], 3).auto).toBe(3);
    expect(g2('match', body, [0, 2, 1], 3).auto).toBe(0);
    expect(g2('match', { ...body, partial: true }, [0, 2, 1], 3).auto).toBe(1);
    expect(g2('match', body, [null, null, null], 3).skipped).toBe(true);
    const p = pb2('match', body, 5);
    expect(p.pairs).toBeUndefined(); expect(p.left.map((x) => x.text)).toEqual(['ГД', 'ПЗ', 'РЛ']);
    expect(p.right.map((x) => x.id).sort()).toEqual([0, 1, 2]); expect(p.right.map((x) => x.id)).not.toEqual([0, 1, 2]);
    expect(vq2('match', body)).toEqual([]);
    expect(vq2('match', { text: 'x', pairs: [{ left: 'a', right: 'b' }] }).length).toBeGreaterThan(0);
  });
  it('варианты с изображением проверяются как обычные', () => {
    const b = { text: 'Какой сигнал?', options: [{ text: '', media_id: 5 }, { text: 'Жёлтый', media_id: 6 }], correct: 1 };
    expect(vq2('single', b)).toEqual([]);
    expect(g2('single', b, 1, 1).auto).toBe(1);
    expect(vq2('single', { ...b, options: [{ text: '' }, 'a'] })).toContain('Пустой вариант ответа');
  });
  it('ручная длительность заменяет правило N минут', () => {
    const now = Date.parse('2026-11-29T10:00:00Z');
    expect(ad2(10, null, now)).toBe('2026-11-29T10:10:00.000Z');
    expect(ad2(10, null, now, 25)).toBe('2026-11-29T10:25:00.000Z');
  });
});

import { normQ } from '../src/home.js';
describe('t22 поиск', () => {
  it('нормализация кодов и написаний', () => {
    expect(normQ('35P')).toBe('35п'); expect(normQ('35 п')).toBe('35п'); expect(normQ('Ёлка «Гейт»')).toBe('елка гейт');
    expect(normQ('где сбор 5 гейт')).toBe('где сбор 5 гейт');
    expect(normQ('A-21')).toBe('а21'); expect(normQ('а 21')).toBe('а21');
    expect(normQ('выбивает автомат A21')).toBe('выбивает автомат а21');
  });
});

import { parseManualTable } from '../src/fbx.js';
import { predict as pr3 } from '../src/forecast-core.js';
describe('t22 прогноз', () => {
  it('ручная таблица владельца и прогноз по ней', () => {
    const rows = parseManualTable('1;Нижний Новгород;19;16;1;2;56;17;49;LWWWW\n2;Урал;19;11;5;3;30;15;38;DWWDW\nмусор\n12;Шинник;19;6;4;9;20;27;22;LLDWL');
    expect(rows.length).toBe(3); expect(rows[1].gd).toBe(15); expect(rows[2].points).toBe(22);
    const st = (r) => ({ season: { n: r.played, ppg: r.points / r.played, gdpg: r.gd / r.played, draws: r.draw } });
    expect(pr3(st(rows[1]), st(rows[2])).outcome).toBe('home');
    expect(pr3({ season: { n: 1 } }, st(rows[2])).outcome).toBe('nodata');
  });
});

// ===== B12: 14 праздничных тем =====
import { PRESETS as HP, easterDate, nthWeekday, defaultPeriod as hDefault, validateHolidays as hValidate, activeHoliday as hActive, findConflicts as hConf } from '../../web/src/lib/holiday-core.js';
describe('t22 праздничные темы', () => {
  it('в галерее 14 новых тем + прежние', () => {
    const t22 = ['metroday', 'transport', 'volunteer', 'footballday', 'independence', 'russia', 'may1', 'jun1', 'birthday', 'fatherday', 'motherday', 'elderly', 'easter', 'christmas'];
    for (const k of t22) expect(HP[k]?.name, k).toBeTruthy();
    expect(new Set(t22.map((k) => HP[k].name)).size).toBe(14);
  });
  it('Пасха и плавающие даты', () => {
    expect(easterDate(2026)).toBe('2026-04-12'); expect(easterDate(2027)).toBe('2027-05-02'); expect(easterDate(2026, 'western')).toBe('2026-04-05');
    expect(nthWeekday(2026, 10, 0, 3)).toBe('2026-10-18'); expect(nthWeekday(2026, 11, 0, -1)).toBe('2026-11-29');
    expect(hDefault('motherday', Date.parse('2026-11-01T00:00:00Z'))).toEqual(['2026-11-28T00:00', '2026-11-29T23:59']);
    expect(hDefault('easter', Date.parse('2026-06-01T00:00:00Z'), { dates: { 2027: '2027-05-03' } })[0]).toBe('2027-05-02T00:00');
  });
  it('независимость требует страну, название и дату; совпадение событий решает приоритет', () => {
    expect(hValidate({ themes: [{ id: 'i', name: 'Н', preset: 'independence', enabled: true }] })).toMatch(/страну/);
    const ny = { id: 'ny', name: 'НГ', preset: 'newyear', enabled: true, scope: 'all', start: '2026-12-20T00:00', end: '2027-01-10T23:59', priority: 0 };
    const xm = { id: 'xm', name: 'Рождество', preset: 'christmas', enabled: true, scope: 'all', start: '2027-01-06T00:00', end: '2027-01-08T23:59', priority: 1 };
    expect(hConf({ themes: [ny, xm] })).toEqual([]);
    expect(hActive({ themes: [ny, xm] }, 'metro', Date.parse('2027-01-07T06:00:00Z')).id).toBe('xm');
    expect(hActive({ themes: [ny, xm] }, 'metro', Date.parse('2027-01-09T06:00:00Z')).id).toBe('ny');
    expect(hActive({ themes: [ny, xm] }, 'metro', Date.parse('2027-01-11T06:00:00Z'))).toBe(null);
  });
  it('личный день рождения — только в день рождения пользователя', () => {
    const b = { themes: [{ id: 'b', name: 'ДР', preset: 'birthday', mode: 'personal', enabled: true, scope: 'all' }] };
    const now = Date.parse('2026-11-29T10:00:00Z');
    expect(hActive(b, 'other', now, { birth_date: '1990-11-29' })?.id).toBe('b');
    expect(hActive(b, 'other', now, { birth_date: '1990-11-28' })).toBe(null);
    expect(hValidate(b)).toBe(null);
  });
});

// ===== T25: таблица Sports.ru, команды, соперник =====
import { readFileSync } from 'node:fs';
import { parseSportsRuTable, parsePastedTable } from '../src/league.js';
import { matchTeams, findTeam, normTeam } from '../../web/src/lib/teams.js';
const fx = (n) => readFileSync(new URL(`./fixtures/sportsru_${n}.html`, import.meta.url), 'utf8');
describe('t25 таблица лиги', () => {
  it('Первая лига: 18 команд, колонки М В Н П Заб Проп О', () => { const t = parseSportsRuTable(fx('1liga'), 18); expect(t.rows).toHaveLength(18); expect(t.season).toBe('2026/2027'); expect(t.rows.find((r) => r.team === 'Урал')).toBeTruthy(); expect(t.rows.some((r) => r.team === 'Шинник')).toBe(true); });
  it('РПЛ: 16 команд, И В Н П ЗМ ПМ РМ О', () => { const t = parseSportsRuTable(fx('rfpl'), 16); expect(t.rows).toHaveLength(16); expect(t.rows[0].points).toBeGreaterThan(0); });
  it('неверная вёрстка → понятная ошибка', () => {
    expect(() => parseSportsRuTable(fx('1liga'), 16)).toThrow(/ожидалось 16/);
    expect(() => parseSportsRuTable('<html>нет</html>')).toThrow(/не найдена таблица/);
    expect(() => parseSportsRuTable(fx('1liga').replace(/>Заб</, '>XX<'), 18)).toThrow(/нет колонок/);
  });
  it('вставка из буфера: Первая лига, РПЛ, точки с запятой', () => {
    const p = parsePastedTable('Команда М В Н П\n1\tНижний Новгород\t19\t16\t1\t2\t56\t17\t49\n2\tЗенит\t\t\t16\t11\t1\t4\t37\t19\t+18\t34\n3;Шинник;19;8;4;7;20;16;28');
    expect(p.rows.map((r) => [r.team, r.points])).toEqual([['Нижний Новгород', 49], ['Зенит', 34], ['Шинник', 28]]); expect(p.skipped).toHaveLength(1);
  });
});
describe('t25 соперник', () => {
  it('«Урал, Шинник» и «Домашний матч ФК "Урал" - ФК "Шинник"» → соперник Шинник', () => {
    expect(matchTeams({ teams: 'Урал, Шинник', meta: {} })).toMatchObject({ home: 'Урал', away: 'Шинник', opponent: 'Шинник', uralHome: true });
    expect(matchTeams({ title: 'Домашний матч ФК "Урал" - ФК "Шинник"', meta: {} }).opponent).toBe('Шинник');
    expect(matchTeams({ teams: 'Шинник — Урал', meta: {} })).toMatchObject({ opponent: 'Шинник', uralHome: false });
  });
  it('нечёткое совпадение: регистр, ё, ФК, опечатка, алиас', () => {
    const rows = parseSportsRuTable(fx('1liga'), 18).rows;
    expect(normTeam('ФК «Шинник»')).toBe('шинник');
    expect(findTeam('шиник', rows).row.team).toBe('Шинник');
    expect(findTeam('ФК "ШИННИК"', rows).how).toBe('exact');
    expect(findTeam('Ярославцы', rows, { 'Ярославцы': 'Шинник' }).how).toBe('alias');
    expect(findTeam('Барселона', rows)).toBe(null);
  });
});

describe('t25: версия кэша при 429 от KV', () => {
  it('bumpVersion не роняет запрос и повторяет запись в фоне', async () => {
    const { bumpVersion } = await import('../src/cache.js');
    let calls = 0; const waits = [];
    const env = { KV: { put: async () => { calls++; if (calls === 1) throw new Error('KV PUT failed: 429 Too Many Requests'); } } };
    const v = await bumpVersion(env, { waitUntil: (p) => waits.push(p) });
    expect(typeof v).toBe('string'); expect(waits.length).toBe(1);
    await waits[0]; expect(calls).toBe(2);
  });
});
