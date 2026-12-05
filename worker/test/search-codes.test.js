import { describe, it, expect } from 'vitest';
import { queryTerms, scorePassage, requiredCount, normCodes, codeVariants, likeOf, excerpt, DEFAULT_INSTR_SYN } from '../../web/src/lib/docsearch.js';

const P = (body, path = 'Неисправности') => ({ path, body });
describe('поиск: коды аппаратов и жаргон', () => {
  it('А21 / A21 / а-21 / а 21 — один код', () => {
    expect(normCodes('выбивает a21')).toBe('выбивает а21');
    expect(normCodes('а 21 выбило')).toBe('а21 выбило');
    expect(normCodes('где сбор 5 гейт')).toBe('где сбор 5 гейт');
    expect(normCodes('а-21')).toBe('а21');
    expect(codeVariants('а21')).toEqual(['а21', 'а-21', 'a21', 'a-21']);
    expect(normCodes('выбивает SF-6'.toLowerCase())).toBe('выбивает sf6');
    expect(codeVariants('sf6')).toEqual(['sf6', 'sf-6']);
  });
  it('«выбивает автомат А21» находит «А-21 отключился», а не «А-210»', () => {
    for (const q of ['выбивает автомат А21', 'выбивает автомат A21', 'выбило а-21']) {
      const t = queryTerms(q, DEFAULT_INSTR_SYN);
      const need = requiredCount(t);
      expect(need).toBe(2); // «автомат» не обязателен при наличии кода
      expect(scorePassage(P('6.1.4. А-21 отключился при включенном ВУД'), t).hit).toBe(need);
      expect(scorePassage(P('А-210 отключился'), t).hit).toBeLessThan(need);
      expect(scorePassage(P('А-21 включен, есть подсветка'), t).hit).toBeLessThan(need);
    }
  });
  it('рядом стоящие слова поднимают пункт; выдержка — у этого места', () => {
    const t = queryTerms('выбивает автомат А21', DEFAULT_INSTR_SYN);
    const near = scorePassage(P('если А-21 вновь отключился перейти на КРУ'), t).sc;
    const far = scorePassage(P('А-21 ' + 'слово '.repeat(60) + 'отключился'), t).sc;
    expect(near).toBeGreaterThan(far);
    const body = 'вступление '.repeat(40) + 'если А-21 вновь отключился перейти на управление от КРУ';
    expect(excerpt(body, t)).toContain('А-21 вновь отключился');
  });
  it('сокращения из 2 букв — только целым словом', () => {
    expect(likeOf('тр')).toEqual(['% тр %', 'тр %', '% тр-%', '% тр']);
    const t = queryTerms('тр не работает', DEFAULT_INSTR_SYN);
    expect(scorePassage(P('требования к работе'), t).hit).toBeLessThan(requiredCount(t));
  });
  it('фраза группы и слово той же группы не дублируют условие', () => {
    expect(queryTerms('не горит свет', DEFAULT_INSTR_SYN).length).toBe(1);
  });
  it('словарь большой', () => { expect(DEFAULT_INSTR_SYN.length).toBeGreaterThan(60); });
});
