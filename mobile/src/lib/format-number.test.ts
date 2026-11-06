import { formatNumber } from './format-number';

describe('formatNumber', () => {
  it('adds thousands marks in English', () => {
    expect(formatNumber(1554510, 'en')).toBe('1,554,510');
  });

  it('groups the thousands for Arabic too (in Western or Arabic digits, as the phone sets)', () => {
    expect(formatNumber(1554510, 'ar')).toMatch(/^(1.554.510|١.٥٥٤.٥١٠)$/u);
  });
});
