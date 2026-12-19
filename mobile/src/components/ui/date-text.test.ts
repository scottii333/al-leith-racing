import { dateText } from './date-text';

describe('dateText', () => {
  it('writes a day with a short month, so it fits the half-width pill', () => {
    expect(dateText(new Date(2026, 11, 18, 9, 5), 'date', 'en')).toBe('18 Dec 2026');
  });

  it('writes a time on the 24-hour clock', () => {
    expect(dateText(new Date(2026, 11, 18, 9, 5), 'time', 'en')).toBe('09:05');
    expect(dateText(new Date(2026, 11, 18, 16, 53), 'time', 'en')).toBe('16:53');
  });
});
