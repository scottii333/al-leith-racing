import { formatDate, formatMoment, formatToday } from './format-date';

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

describe('formatMoment', () => {
  // Newer ICU data puts a narrow no-break space before "pm"; the test reads any space the same.
  const plain = (text: string) => text.replace(/\s/g, ' ');

  it('writes the day and the time in 12 hours, in the phone’s own time zone', () => {
    expect(plain(formatMoment(new Date(2026, 11, 16, 18, 42).toISOString(), 'en'))).toBe(
      '16 Dec 2026, 6:42 pm',
    );
  });

  it('writes the morning as am and the minutes with two digits', () => {
    expect(plain(formatMoment(new Date(2026, 11, 16, 6, 5).toISOString(), 'en'))).toBe(
      '16 Dec 2026, 6:05 am',
    );
  });

  it('writes Arabic with Arabic letters', () => {
    expect(formatMoment('2026-12-16T09:30:00.000Z', 'ar')).toMatch(/[؀-ۿ]/);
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
