import { monthGrid, monthsWith } from '@/lib/month-grid';

import {
  getUpcomingRaceDays,
  headlineClass,
  isFeatureRace,
  todayIso,
  type RaceDay,
} from './race-days';

describe('getUpcomingRaceDays', () => {
  it('keeps today and later, soonest first', () => {
    const days = getUpcomingRaceDays('2026-11-07');
    expect(days[0]?.date).toBe('2026-11-12');
    expect(days.map((day) => day.date)).toEqual([...days.map((day) => day.date)].sort());
  });

  it('leaves out days that have passed, but keeps a race day that is today', () => {
    expect(getUpcomingRaceDays('2026-11-13')[0]?.date).toBe('2026-11-20');
    expect(getUpcomingRaceDays('2026-11-12')[0]?.date).toBe('2026-11-12');
  });

  it('gives nothing once the season list is over', () => {
    expect(getUpcomingRaceDays('2027-01-01')).toEqual([]);
  });
});

describe('headlineClass and isFeatureRace', () => {
  const day = (classes: RaceDay['races'][number]['class'][]): RaceDay => ({
    date: '2026-12-01',
    venue: 'meydan',
    races: classes.map((cls) => ({
      class: cls,
      breed: 'thoroughbred',
      ages: { age: 3, plus: true },
      metres: 1200,
      surface: 'dirt',
      prize: 1,
    })),
  });

  it('picks the strongest Group or Listed class of the day', () => {
    expect(headlineClass(day(['listed', 'G2', 'maiden']))).toBe('G2');
    expect(headlineClass(day(['G3', 'G1']))).toBe('G1');
  });

  it('gives nothing for a day with only ordinary races', () => {
    expect(headlineClass(day(['maiden', 'handicap']))).toBeUndefined();
  });

  it('marks Group and Listed races as feature races', () => {
    const [listed, maiden] = day(['listed', 'maiden']).races;
    expect(listed && isFeatureRace(listed)).toBe(true);
    expect(maiden && isFeatureRace(maiden)).toBe(false);
  });
});

describe('todayIso', () => {
  it('writes the date as YYYY-MM-DD with leading zeros', () => {
    expect(todayIso(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('monthGrid', () => {
  it('starts November 2026 on a Sunday, the last square of the first week', () => {
    const cells = monthGrid(2026, 11);
    expect(cells.slice(0, 6).every((cell) => cell.day === null)).toBe(true);
    expect(cells[6]).toEqual({ day: 1, iso: '2026-11-01' });
  });

  it('starts December 2026 on a Tuesday and fills whole weeks', () => {
    const cells = monthGrid(2026, 12);
    expect(cells[1]).toEqual({ day: 1, iso: '2026-12-01' });
    expect(cells.length % 7).toBe(0);
    expect(cells.filter((cell) => cell.day !== null)).toHaveLength(31);
  });

  it('lists each month that has race days once, in order', () => {
    expect(monthsWith(['2026-12-04', '2026-11-12', '2026-11-20'])).toEqual(['2026-11', '2026-12']);
  });
});
