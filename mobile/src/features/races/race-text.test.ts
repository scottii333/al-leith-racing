import type { RaceDay } from '@/lib/data/race-days';

import { pluralForm, raceDayDate, raceExtras } from './race-text';

const day: RaceDay = { date: '2026-11-12', venue: 'abudhabi', races: [] };

describe('race text', () => {
  it('writes the day short for the cards and long for the heading', () => {
    expect(raceDayDate(day, 'en')).toBe('Thu 12 Nov');
    expect(raceDayDate(day, 'en', true)).toBe('Thursday 12 November 2026');
  });

  it('writes the day with digits 0-9 in Arabic too', () => {
    expect(raceDayDate(day, 'ar')).toMatch(/12/);
    expect(raceDayDate(day, 'ar', true)).toContain('2026');
    expect(raceDayDate(day, 'ar', true)).not.toMatch(/[\u0660-\u0669]/u);
  });

  it('writes the distance with digits 0-9 in Arabic too', () => {
    const race = { time: undefined, metres: 1600, raceClass: undefined };
    expect(raceExtras(race, (metres) => `${metres}m`, 'ar')).toBe('1,600m');
  });

  it('picks the plural form by the Unicode rules', () => {
    expect([0, 1, 7].map((n) => pluralForm(n, 'en'))).toEqual(['zero', 'one', 'other']);
    expect([0, 1, 2, 3, 10, 11, 99, 100, 103].map((n) => pluralForm(n, 'ar'))).toEqual([
      'zero',
      'one',
      'two',
      'few',
      'few',
      'many',
      'many',
      'other',
      'few',
    ]);
  });
});
