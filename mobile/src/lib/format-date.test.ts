import { formatDate } from './format-date';

describe('formatDate', () => {
  it('writes a short English date', () => {
    expect(formatDate('2026-11-01', 'en')).toBe('1 Nov 2026');
  });

  it('does not move the day because of the time zone', () => {
    expect(formatDate('2026-01-01', 'en')).toBe('1 Jan 2026');
  });

  it('writes Arabic with Arabic letters', () => {
    expect(formatDate('2026-11-01', 'ar')).toMatch(/[؀-ۿ]/);
  });
});
