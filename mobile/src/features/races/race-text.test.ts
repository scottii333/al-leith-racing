import type { Race, RaceDay } from '@/lib/data/race-days';

import {
  monthTitle,
  pluralForm,
  raceCount,
  raceDayDate,
  raceDetails,
  raceTitle,
} from './race-text';

const prep: Race = {
  name: 'HH The President Cup Prep',
  breed: 'arabian',
  class: 'G3',
  ages: { age: 4, plus: true },
  metres: 2200,
  surface: 'turf',
  prize: 111_000,
};
const handicap: Race = {
  number: 4,
  breed: 'thoroughbred',
  class: 'handicap',
  band: '85-105',
  ages: { nh: 2, sh: 3 },
  metres: 1400,
  surface: 'dirt',
  prize: 300_000,
};
const day: RaceDay = { date: '2026-11-12', venue: 'abudhabi', races: [prep] };

describe('race text', () => {
  it('words a race exactly like the website', () => {
    expect(raceDetails(prep, 'en')).toBe(
      'Purebred Arabian • Group 3 • For 4YO+ • 2,200m • Turf • AED 111,000',
    );
    expect(raceDetails(handicap, 'en')).toBe(
      'Thoroughbred • Handicap (85-105) • For NH 2YO, SH 3YO • 1,400m • Dirt • AED 300,000',
    );
  });

  it('uses the official name, or "Race 4" for an unnamed race', () => {
    expect(raceTitle(prep, 0, 'en')).toBe('HH The President Cup Prep');
    expect(raceTitle(handicap, 3, 'en')).toBe('Race 4');
  });

  it('writes the day short for the cards and long for the heading', () => {
    expect(raceDayDate(day, 'en')).toBe('Thu 12 Nov');
    expect(raceDayDate(day, 'en', true)).toBe('Thursday 12 November 2026');
    expect(monthTitle('2026-12', 'en')).toBe('December 2026');
  });

  it('counts races with the right word in both languages', () => {
    expect(raceCount(1, 'en')).toBe('1 race');
    expect(raceCount(7, 'en')).toBe('7 races');
    expect(raceCount(1, 'ar')).toBe('سباق واحد');
    expect(raceCount(2, 'ar')).toBe('سباقان');
  });

  it('picks the Arabic plural form by the Unicode rules', () => {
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
    expect(raceCount(7, 'ar')).toBe('7 سباقات');
  });
});
