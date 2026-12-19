import { createRaceDaySchema } from './race-days.schemas.js';
import { uaeToday } from '../common/uae-date.js';

const day = {
  raceDate: uaeToday(),
  venue: 'meydan',
  races: [{ breed: 'arabian', metres: 2000, surface: 'dirt' }],
};
const withRace = (race: Record<string, unknown>) => ({
  ...day,
  races: [{ ...day.races[0], ...race }],
});

describe('createRaceDaySchema', () => {
  it('accepts both ways the calendar writes ages, and a handicap band', () => {
    for (const race of [
      { ages: { minAge: 4, andUp: true } },
      { ages: { northernAge: 2, southernAge: 3 } },
      { raceClass: 'handicap', band: '70-90' },
    ]) {
      expect(createRaceDaySchema.safeParse(withRace(race)).success).toBe(true);
    }
  });

  it('refuses a past date, no races, an unknown racecourse and a distance out of range', () => {
    for (const bad of [
      { ...day, raceDate: '2020-01-01' },
      { ...day, races: [] },
      { ...day, venue: 'ascot' },
      withRace({ metres: 700 }),
      withRace({ band: 'seventy' }),
    ]) {
      expect(createRaceDaySchema.safeParse(bad).success).toBe(false);
    }
  });

  it('refuses hidden characters in the race name, a band written backwards, a repeated number and a huge prize', () => {
    for (const bad of [
      withRace({ name: 'Cup\u0000' }),
      withRace({ name: 'Cup\u202eevil' }),
      withRace({ raceClass: 'handicap', band: '90-70' }),
      withRace({ prizeAed: 2_000_000_000 }),
      {
        ...day,
        races: [
          { ...day.races[0], number: 1 },
          { ...day.races[0], number: 1 },
        ],
      },
    ]) {
      expect(createRaceDaySchema.safeParse(bad).success).toBe(false);
    }
  });
});
