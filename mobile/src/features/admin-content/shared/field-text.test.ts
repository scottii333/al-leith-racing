import { countLetters, countLettersByPattern, DIRECTION_OF } from './field-text';

describe('countLetters', () => {
  it('counts what a person sees, not the codes', () => {
    expect(countLetters('Karl Burke')).toBe(10);
    expect(countLetters('كارل بيرك')).toBe(9);
    expect(countLetters('é')).toBe(1);
    expect(countLetters('e\u0301')).toBe(1);
    expect(countLetters('🐎')).toBe(1);
    expect(countLetters('')).toBe(0);
  });
});

describe('countLettersByPattern', () => {
  it('counts the same without Intl.Segmenter', () => {
    expect(countLettersByPattern('Karl Burke')).toBe(10);
    expect(countLettersByPattern('كارل بيرك')).toBe(9);
    expect(countLettersByPattern('e\u0301')).toBe(1);
    expect(countLettersByPattern('🐎')).toBe(1);
    expect(countLettersByPattern('👨\u200D👩\u200D👧')).toBe(1);
    expect(countLettersByPattern('🇦🇪')).toBe(1);
    expect(countLettersByPattern('')).toBe(0);
  });
});

describe('DIRECTION_OF', () => {
  it('types English left to right and Arabic right to left', () => {
    expect(DIRECTION_OF).toEqual({ en: 'ltr', ar: 'rtl' });
  });
});
