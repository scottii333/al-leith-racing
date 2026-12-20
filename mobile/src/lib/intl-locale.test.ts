import { intlLocale } from './intl-locale';

describe('intlLocale', () => {
  it('pins Arabic to Latin digits and the Gregorian calendar', () => {
    expect(intlLocale('ar')).toBe('ar-u-ca-gregory-nu-latn');
  });

  it('keeps English as British English', () => {
    expect(intlLocale('en')).toBe('en-GB');
  });

  it('writes digits 0-9 in both languages, whatever the phone prefers', () => {
    for (const language of ['en', 'ar'] as const) {
      const text = new Intl.NumberFormat(intlLocale(language)).format(1234567.89);
      expect(text).not.toMatch(/[\u0660-\u0669\u06F0-\u06F9]/);
      expect(text).toMatch(/1.234.567/);
    }
  });
});
