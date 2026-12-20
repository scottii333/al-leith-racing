import { formatNumber } from './format-number';

describe('formatNumber', () => {
  it('adds thousands marks in English', () => {
    expect(formatNumber(1554510, 'en')).toBe('1,554,510');
  });

  it('groups the thousands for Arabic too, in digits 0-9', () => {
    expect(formatNumber(1554510, 'ar')).toMatch(/^1.554.510$/u);
  });

  it('never writes Arabic-Indic digits, in either language', () => {
    for (const language of ['en', 'ar'] as const) {
      expect(formatNumber(1234567890, language)).not.toMatch(/[\u0660-\u0669\u06F0-\u06F9]/u);
    }
  });
});
