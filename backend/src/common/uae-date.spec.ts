import { uaeToday, uaeYear } from './uae-date.js';

describe('uaeToday', () => {
  it("uses the UAE's day, four hours ahead of UTC", () => {
    expect(uaeToday(new Date('2026-12-31T19:59:00Z'))).toBe('2026-12-31');
    expect(uaeToday(new Date('2026-12-31T20:00:00Z'))).toBe('2027-01-01');
    expect(uaeYear(new Date('2026-12-31T20:00:00Z'))).toBe(2027);
  });
});
