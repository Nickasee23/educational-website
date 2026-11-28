import { describe, it, expect } from 'vitest';
import { periodKey, pickCard } from '../src/review.js';
import { findConflicts, activeHoliday, validateHolidays, toMs, decoLevel, areaOf } from '../../web/src/lib/holiday-core.js';

describe('periodKey', () => {
  it('день по Екатеринбургу (UTC+5)', () => {
    expect(periodKey('day', Date.parse('2026-11-27T18:59:00Z'))).toBe('D2026-11-27');
    expect(periodKey('day', Date.parse('2026-11-27T19:00:00Z'))).toBe('D2026-11-28');
  });
  it('неделя начинается в понедельник', () => {
    expect(periodKey('week', Date.parse('2026-11-29T18:00:00Z'))).toBe('W2026-11-23'); // вс 23:00 Екб
    expect(periodKey('week', Date.parse('2026-11-29T19:00:00Z'))).toBe('W2026-11-30'); // пн 00:00 Екб
  });
});

describe('pickCard', () => {
  const cards = [{ id: 1, doc_id: 10, format: 'text' }, { id: 2, doc_id: 10, format: 'photo' }, { id: 3, doc_id: 20, format: 'photo' }, { id: 4, doc_id: 20, format: 'text' }];
  it('сначала непоказанные, чередуя документ и формат', () => {
    for (let k = 0; k < 20; k++) { const c = pickCard(cards, [1], Math.random); expect(c.id).toBe(3); }
  });
  it('после исчерпания — новый круг, не с прошлой темы', () => {
    for (let k = 0; k < 30; k++) expect(pickCard(cards, [4, 3, 2, 1]).id).not.toBe(4);
  });
  it('второй круг снова идёт по непоказанным', () => {
    expect(pickCard(cards, [1, 4, 3, 2, 1], () => 0).id).toBe(3);
    for (let k = 0; k < 10; k++) expect(pickCard(cards, [2, 4, 1, 4, 3, 2, 1]).id).toBe(3);
  });
  it('пустой набор', () => { expect(pickCard([], [])).toBeNull(); });
});

describe('holiday-core', () => {
  const ny = { id: 'ny', name: 'Новый год', enabled: true, scope: 'all', start: '2026-12-25T00:00', end: '2027-01-09T00:00', priority: 0 };
  const hw = { id: 'hw', name: 'Хэллоуин', enabled: true, scope: 'metro', start: '2027-01-01T00:00', end: '2027-01-02T00:00', priority: 0 };
  it('время Екатеринбурга', () => { expect(toMs('2026-12-25T00:00')).toBe(Date.parse('2026-12-24T19:00:00Z')); });
  it('конфликт пересечения в одной области', () => {
    expect(findConflicts({ themes: [ny, hw] }).length).toBe(1);
    expect(validateHolidays({ themes: [ny, hw] })).toMatch(/Пересекаются/);
    expect(findConflicts({ themes: [ny, { ...hw, priority: 1 }] }).length).toBe(0);
    expect(findConflicts({ themes: [ny, { ...hw, scope: 'football', start: '2027-02-01T00:00', end: '2027-02-02T00:00' }] }).length).toBe(0);
  });
  it('автоматический старт/окончание и приоритет', () => {
    const h = { themes: [ny, { ...hw, priority: 1 }] };
    expect(activeHoliday(h, 'metro', toMs('2026-12-24T23:59'))).toBeNull();
    expect(activeHoliday(h, 'metro', toMs('2026-12-25T00:00')).id).toBe('ny');
    expect(activeHoliday(h, 'metro', toMs('2027-01-01T12:00')).id).toBe('hw');
    expect(activeHoliday(h, 'football', toMs('2027-01-01T12:00')).id).toBe('ny');
    expect(activeHoliday(h, 'login', toMs('2027-01-09T00:00'))).toBeNull();
  });
  it('«Вернуть базовую тему» и «Применить сейчас»', () => {
    const now = toMs('2026-12-30T12:00');
    expect(activeHoliday({ themes: [ny], override: { mode: 'base', until: '2027-01-08T19:00:00Z' } }, 'other', now)).toBeNull();
    expect(activeHoliday({ themes: [ny], override: { mode: 'base', until: '2026-12-29T00:00:00Z' } }, 'other', now).id).toBe('ny');
    expect(activeHoliday({ themes: [{ ...hw, enabled: false }], override: { mode: 'theme', id: 'hw', until: null } }, 'metro', now).id).toBe('hw');
  });
  it('уровни оформления', () => {
    expect(decoLevel('/login', false)).toBe('strong');
    expect(decoLevel('/attempt/5', true)).toBe('test');
    expect(decoLevel('/metro/library', true)).toBe('calm');
    expect(areaOf('/football/match/1', true)).toBe('football');
  });
});
