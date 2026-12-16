import { translate } from '@/i18n';

import { daysUntil, raceCountdown, uaeToday } from './race-when';

const say =
  (language: 'en' | 'ar') =>
  (key: Parameters<typeof translate>[1], values?: Record<string, string>) =>
    translate(language, key, values);

describe('uaeToday', () => {
  it('is already the next day in the UAE at 20:00 UTC', () => {
    expect(uaeToday(Date.parse('2026-12-16T19:59:00Z'))).toBe('2026-12-16');
    expect(uaeToday(Date.parse('2026-12-16T20:00:00Z'))).toBe('2026-12-17');
  });
});

describe('daysUntil', () => {
  it('counts whole days, across a month and a year', () => {
    expect(daysUntil('2026-12-23', '2026-12-16')).toBe(7);
    expect(daysUntil('2027-01-02', '2026-12-31')).toBe(2);
    expect(daysUntil('2026-12-16', '2026-12-16')).toBe(0);
    expect(daysUntil('2026-12-15', '2026-12-16')).toBe(-1);
  });
});

describe('raceCountdown', () => {
  it('says today, tomorrow or in how many days', () => {
    expect(raceCountdown(0, say('en'), 'en')).toBe('Today');
    expect(raceCountdown(1, say('en'), 'en')).toBe('Tomorrow');
    expect(raceCountdown(7, say('en'), 'en')).toBe('In 7 days');
  });

  it('uses the Arabic plural forms', () => {
    expect(raceCountdown(2, say('ar'), 'ar')).toBe('بعد يومين');
    expect(raceCountdown(5, say('ar'), 'ar')).toBe('بعد 5 أيام');
    expect(raceCountdown(11, say('ar'), 'ar')).toBe('بعد 11 يومًا');
  });

  it('says nothing once the race has passed', () => {
    expect(raceCountdown(-1, say('en'), 'en')).toBeUndefined();
  });
});
