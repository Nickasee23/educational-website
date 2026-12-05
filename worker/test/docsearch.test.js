import { describe, it, expect } from 'vitest';
import { correct, queryTerms, DEFAULT_INSTR_SYN, stem, edits1 } from '../../web/src/lib/docsearch.js';

describe('исправление опечаток (расстояние 1 по основам)', () => {
  const vocab = ['тормоз', 'тормозн', 'тормож', 'двер', 'створк', 'закрыва', 'буксол'];
  it('тармоза / тормаза → тормоз; неизвестное слово без близких — пусто', () => {
    expect(correct('тармоза', vocab)).toContain('тормоз');
    expect(correct('тормаза', vocab)).toContain('тормоз');
    expect(correct('xyzabcde', vocab)).toEqual([]);
    expect(correct('тормоз', vocab)).toEqual([]); // уже в словаре — не «исправляем»
  });
  it('queryTerms подставляет исправление в варианты поиска', () => {
    const t = queryTerms('тармоза', DEFAULT_INSTR_SYN, vocab);
    expect(t[0].alts).toContain('тормоз');
    expect(t[0].fixed).toContain('тормоз');
  });
  it('перебор 1-редакций одного слова — доли миллисекунды, не зависит от размера словаря линейно в переборе соседей', () => {
    const big = [];
    for (let i = 0; i < 20000; i++) big.push('слово' + i);
    big.push('тормоз');
    const t0 = performance.now();
    const hits = correct('тармоза', big);
    const ms = performance.now() - t0;
    expect(hits).toContain('тормоз');
    expect(ms).toBeLessThan(20);
    expect(edits1('тармоз').length).toBeGreaterThan(100);
    expect(stem('тармоза')).toBe('тармоз');
  });
});
