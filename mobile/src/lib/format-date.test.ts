import { formatDate, formatDay, formatMoment, formatTimeOfDay, formatToday } from './format-date';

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

describe('digits 0-9 in both languages', () => {
  const arabicDigits = /[\u0660-\u0669\u06F0-\u06F9]/u;
  const moment = '2026-12-16T14:42:00.000Z';

  it('writes every date and time with Latin digits, in Arabic too', () => {
    const texts = [
      formatDate('2026-11-01', 'ar'),
      formatMoment(moment, 'ar'),
      formatToday('ar', new Date(2026, 10, 6)),
      formatDay(moment, 'ar', 'Asia/Dubai'),
      formatTimeOfDay(moment, 'ar', 'Asia/Dubai'),
    ];
    for (const text of texts) {
      expect(text).not.toMatch(arabicDigits);
      expect(text).toMatch(/[0-9]/);
    }
  });

  it('writes the Gregorian year, not the Hijri one', () => {
    expect(formatDate('2026-11-01', 'ar')).toContain('2026');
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

describe('formatDay and formatTimeOfDay', () => {
  const plain = (text: string) => text.replace(/\s/g, ' ');
  // 18:42 in Dubai (UTC+4) is 14:42 in UTC: the same moment, a different clock.
  const moment = '2026-12-16T14:42:00.000Z';

  it('writes the day with the full month, in the time zone given', () => {
    expect(formatDay(moment, 'en', 'Asia/Dubai')).toBe('16 December 2026');
    expect(formatDay('2026-12-16T21:30:00.000Z', 'en', 'Asia/Dubai')).toBe('17 December 2026');
  });

  it('writes the time in 12 hours, in the time zone given', () => {
    expect(plain(formatTimeOfDay(moment, 'en', 'Asia/Dubai'))).toBe('6:42 pm');
    expect(plain(formatTimeOfDay(moment, 'en', 'UTC'))).toBe('2:42 pm');
  });

  it('writes Arabic with Arabic letters', () => {
    expect(formatDay(moment, 'ar', 'Asia/Dubai')).toMatch(/[؀-ۿ]/);
    expect(formatTimeOfDay(moment, 'ar', 'Asia/Dubai')).toMatch(/[؀-ۿ]/);
  });
});
