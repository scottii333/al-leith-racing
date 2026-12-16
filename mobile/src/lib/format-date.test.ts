import { formatDate, formatDayOf, formatToday } from './format-date';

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

describe('formatDayOf', () => {
  it('writes the day of a moment like formatDate, in the phone’s own time zone', () => {
    const moment = new Date(2026, 11, 16, 12, 0).toISOString();
    expect(formatDayOf(moment, 'en')).toBe('16 Dec 2026');
  });

  it('writes Arabic with Arabic letters', () => {
    expect(formatDayOf('2026-12-16T09:30:00.000Z', 'ar')).toMatch(/[؀-ۿ]/);
  });
});

describe('formatToday', () => {
  it('writes the weekday, day and month in English', () => {
    expect(formatToday('en', new Date(2026, 10, 6))).toBe('Friday 6 November');
  });

  it('writes Arabic for Arabic', () => {
    expect(formatToday('ar', new Date(2026, 10, 6))).toMatch(/نوفمبر/);
  });
});
