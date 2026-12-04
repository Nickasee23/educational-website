import { describe, it, expect } from 'vitest';
import { grade, publicBody, summarize, pickFootball, testWindow, validateQuestion, combineManual, mulberry } from '../src/grading.js';
import { parseRange } from '../src/media.js';
import { hashPassword, verifyPassword, normPhone, passwordProblem, generatePassword } from '../src/util.js';
import { ekbToUtc } from '../src/football.js';

describe('автопроверка', () => {
  it('один вариант', () => {
    expect(grade('single', { correct: 2 }, 2, 1).auto).toBe(1);
    expect(grade('single', { correct: 2 }, 1, 1).auto).toBe(0);
  });
  it('несколько вариантов: полный набор и частичные баллы', () => {
    expect(grade('multi', { correct: [0, 2] }, [2, 0], 2).auto).toBe(2);
    expect(grade('multi', { correct: [0, 2] }, [0], 2).auto).toBe(0);
    expect(grade('multi', { correct: [0, 2], partial: true }, [0], 2).auto).toBe(1);
    expect(grade('multi', { correct: [0, 2], partial: true }, [0, 1], 2).auto).toBe(0);
  });
  it('слово с допустимыми написаниями, ё=е, регистр', () => {
    expect(grade('text', { accepted: ['Жёлтый'] }, ' желтый ', 1).auto).toBe(1);
    expect(grade('text', { accepted: ['красный'] }, 'зелёный', 1).auto).toBe(0);
  });
  it('несколько пропусков — пропорционально', () => {
    expect(grade('blanks', { blanks: [['а'], ['б']] }, ['а', 'x'], 2).auto).toBe(1);
  });
  it('число: значение с допуском и интервал', () => {
    expect(grade('number', { value: 5.1, tolerance: 0.1 }, '5,2', 1).auto).toBe(1);
    expect(grade('number', { min: 3, max: 4 }, '4', 1).auto).toBe(1);
    expect(grade('number', { min: 3, max: 4 }, '4.5', 1).auto).toBe(0);
  });
  it('ползунок', () => {
    expect(grade('slider', { min: 0, max: 10, step: 1, range: [4, 6] }, 5, 1).auto).toBe(1);
    expect(grade('slider', { min: 0, max: 10, step: 1, value: 7 }, 6, 1).auto).toBe(0);
  });
  it('последовательность', () => {
    expect(grade('order', { items: ['a', 'b', 'c'] }, [0, 1, 2], 1).auto).toBe(1);
    expect(grade('order', { items: ['a', 'b', 'c'] }, [1, 0, 2], 1).auto).toBe(0);
  });
  it('точка в зоне', () => {
    const z = { zone: { x: 0.1, y: 0.1, w: 0.2, h: 0.2 } };
    expect(grade('point', z, { x: 0.2, y: 0.25 }, 1).auto).toBe(1);
    expect(grade('point', z, { x: 0.5, y: 0.5 }, 1).auto).toBe(0);
  });
  it('кейс с картой: точка автоматически, пояснение вручную', () => {
    const b = { zone: { x: 0, y: 0, w: 0.5, h: 0.5 }, point_points: 2, criteria: 'x' };
    const g = grade('case_map', b, { point: { x: 0.1, y: 0.1 }, text: 'Иду налево' }, 5);
    expect(g).toMatchObject({ auto: 2, review: true });
    expect(combineManual('case_map', b, 2, 3, 5)).toBe(5);
  });
  it('пустой ответ — пропущен, не требует проверки', () => {
    expect(grade('essay', {}, '', 5)).toMatchObject({ auto: 0, review: false, skipped: true });
    expect(grade('essay', {}, 'текст', 5)).toMatchObject({ review: true });
  });
});

describe('скрытие ключей', () => {
  it('не отдаёт правильные ответы и эталоны до сдачи', () => {
    const pb = publicBody('single', { text: 'q', options: ['a', 'b'], correct: 1, reference: 'r', explanation: 'e' });
    expect(pb.correct).toBeUndefined(); expect(pb.reference).toBeUndefined(); expect(pb.explanation).toBeUndefined();
    const pz = publicBody('point', { text: 'q', image_media_id: 1, zone: { x: 0, y: 0, w: 1, h: 1 } });
    expect(pz.zone).toBeUndefined();
    const po = publicBody('order', { text: 'q', items: ['a', 'b', 'c'] }, 5);
    expect(po.items.map((i) => i.id)).not.toEqual([0, 1, 2]);
    expect(publicBody('blanks', { text: '___ ___', blanks: [['a'], ['b']] }).blank_count).toBe(2);
  });
});

describe('итог попытки', () => {
  it('сумма выставленных / сумма максимумов × 100, пока есть кейс — ожидает', () => {
    expect(summarize([{ max_points: 1, auto_points: 1 }, { max_points: 3, auto_points: 0, needs_review: 1, manual_points: null }])).toMatchObject({ score: 1, max: 4, pct: 25, pending: true });
    expect(summarize([{ max_points: 1, auto_points: 1 }, { max_points: 3, auto_points: 0, needs_review: 1, manual_points: 2 }])).toMatchObject({ score: 3, pct: 75, pending: false });
  });
});

describe('футбол: 20 вопросов', () => {
  const pool = Array.from({ length: 30 }, (_, i) => i + 1);
  it('ровно 20 без дублей, сначала невиденные', () => {
    const seen = pool.slice(0, 15);
    const r = pickFootball(pool, seen, 20, mulberry(1));
    expect(r.ok).toBe(true);
    expect(new Set(r.ids).size).toBe(20);
    const fresh = r.ids.slice(0, 15);
    expect(fresh.every((id) => id > 15)).toBe(true);
  });
  it('если в банке меньше 20 — не открывать и показать нехватку', () => {
    expect(pickFootball(pool.slice(0, 17), [], 20)).toEqual({ ok: false, missing: 3 });
  });
  it('окно по времени и ручной старт', () => {
    const now = new Date('2026-12-01T10:00:00Z');
    expect(testWindow({ opens_at: '2026-12-01T09:00:00Z', closes_at: '2026-12-01T11:00:00Z' }, now).open).toBe(true);
    expect(testWindow({ opens_at: '2026-12-01T10:30:00Z' }, now).open).toBe(false);
    expect(testWindow({ closes_at: '2026-12-01T09:59:00Z' }, now).open).toBe(false);
    expect(testWindow({ manual: true, manual_open: false }, now).open).toBe(false);
    expect(testWindow({ manual: true, manual_open: true, closes_at: '2026-12-01T12:00:00Z' }, now).open).toBe(true);
  });
  it('время Екатеринбурга → UTC', () => {
    expect(ekbToUtc('2026-12-01T19:00')).toBe('2026-12-01T14:00:00.000Z');
  });
});

describe('валидация вопросов', () => {
  it('вопрос без ключа — ошибки', () => {
    expect(validateQuestion('single', { text: 'q', options: ['a', 'b'] }).length).toBeGreaterThan(0);
    expect(validateQuestion('essay', { text: 'q' }).length).toBeGreaterThan(0);
    expect(validateQuestion('single', { text: 'q', options: ['a', 'b'], correct: 0 })).toEqual([]);
  });
});

describe('утилиты', () => {
  it('пароли PBKDF2', async () => {
    const h = await hashPassword('секрет-123', 1000);
    expect(await verifyPassword('секрет-123', h)).toBe(true);
    expect(await verifyPassword('другой', h)).toBe(false);
  });
  it('телефон', () => {
    expect(normPhone('+7-900-123-45-67')).toBe('+79001234567');
    expect(normPhone('8 (900) 123 45 67')).toBe('+79001234567');
    expect(normPhone('abc')).toBe(null);
  });
  it('Range', () => {
    expect(parseRange('bytes=0-99', 1000)).toEqual({ offset: 0, length: 100 });
    expect(parseRange('bytes=900-', 1000)).toEqual({ offset: 900, length: 100 });
    expect(parseRange('bytes=-100', 1000)).toEqual({ offset: 900, length: 100 });
    expect(parseRange('bytes=2000-', 1000)).toBe(null);
  });
});

// ===== доработка 28.11 =====
import { textMatches, attemptDeadline, checkKey, AUTO_TYPES, lev } from '../src/grading.js';
describe('t18: нормализация открытого ответа', () => {
  it('регистр, пробелы, ё, тире, кавычки', () => {
    expect(textMatches({ accepted: ['Проспект Космонавтов'] }, '  проспект   космонавтов ')).toBe(true);
    expect(textMatches({ accepted: ['ёлка'] }, 'елка')).toBe(true);
    expect(textMatches({ accepted: ['81-717'] }, '81 717')).toBe(true);
    expect(textMatches({ accepted: ['«Ботаническая»'] }, 'Ботаническая')).toBe(true);
  });
  it('опечатка допускается только с fuzzy и от 5 букв', () => {
    expect(textMatches({ accepted: ['машинист'] }, 'машинсит')).toBe(false);
    expect(textMatches({ accepted: ['машинист'], fuzzy: true }, 'машинист')).toBe(true);
    expect(textMatches({ accepted: ['машинист'], fuzzy: true }, 'машинист')).toBe(true);
    expect(textMatches({ accepted: ['машинист'], fuzzy: true }, 'машинис')).toBe(true);
    expect(textMatches({ accepted: ['дцх'], fuzzy: true }, 'дцп')).toBe(false);
    expect(lev('abc', 'abd')).toBe(1);
  });
  it('ignore_spaces', () => {
    expect(textMatches({ accepted: ['РП-1'], ignore_spaces: true }, 'рп 1')).toBe(true);
    expect(textMatches({ accepted: ['А 44'], ignore_spaces: true }, 'а44')).toBe(true);
  });
});
describe('t18: время попытки', () => {
  it('N вопросов = N минут', () => {
    const now = Date.parse('2026-11-28T10:00:00Z');
    expect(attemptDeadline(20, null, now)).toBe('2026-11-28T10:20:00.000Z');
  });
  it('футбол: не позже закрытия теста', () => {
    const now = Date.parse('2026-11-28T10:00:00Z');
    expect(attemptDeadline(20, '2026-11-28T10:05:00Z', now)).toBe('2026-11-28T10:05:00.000Z');
  });
});
describe('t18: проверка ключа на примерах', () => {
  it('число в интервале', () => {
    const r = checkKey('number', { text: 'x', min: 5, max: 7 }, ['6', '8', '5,5', ''], 1);
    expect(r.map((x) => x.ok)).toEqual([true, false, true, false]);
  });
  it('кейсы не автопроверяемые', () => { expect(AUTO_TYPES.has('essay')).toBe(false); expect(AUTO_TYPES.has('single')).toBe(true); });
});

describe('правило нового пароля', () => {
  it('короткие, без цифры или без буквы — отклоняются', () => {
    expect(passwordProblem('abc123')).toMatch(/не короче 10/);
    expect(passwordProblem('abcdefghijkl')).toMatch(/буквы, и цифры/);
    expect(passwordProblem('1234567890123')).toMatch(/буквы, и цифры/);
    expect(passwordProblem('')).toMatch(/не короче/);
    expect(passwordProblem(undefined)).toMatch(/не короче/);
  });
  it('частые пароли отклоняются', () => {
    expect(passwordProblem('password123')).toMatch(/простой/);
    expect(passwordProblem('Password123')).toMatch(/простой/);
    expect(passwordProblem('qwerty12345')).toMatch(/простой/);
  });
  it('нормальные пароли проходят (в т.ч. кириллица)', () => {
    expect(passwordProblem('Metro-2026-ok')).toBeNull();
    expect(passwordProblem('мойпароль2026х')).toBeNull();
    expect(passwordProblem('a1b2c3d4e5')).toBeNull();
  });
  it('старый пароль из 8 знаков по-прежнему проверяется при входе (verifyPassword не зависит от правила)', async () => {
    const h = await hashPassword('12345678');
    expect(await verifyPassword('12345678', h)).toBe(true);
    expect(passwordProblem('12345678')).not.toBeNull();
  });
  it('временные пароли генерируются длиннее минимума', () => {
    expect(generatePassword(12).length).toBeGreaterThanOrEqual(10);
  });
});
