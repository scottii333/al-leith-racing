import type { UpcomingRace } from '@/lib/api/races';

import { asInput, EMPTY_RACE_FORM, formOfRace, sameRaceForm } from './race-form-values';

const race: UpcomingRace = {
  key: 'race-1',
  trainerId: 'acct-karl',
  trainerName: 'Karl Burke',
  horse: 'Sample Star',
  horseSlug: 'sample-star',
  race: 'Sample Cup',
  racecourse: 'Meydan',
  date: '2026-12-23',
  time: '19:30',
  metres: 1600,
  raceClass: 'Handicap',
};

describe('formOfRace', () => {
  it('fills every box with the race as our server keeps it', () => {
    expect(asInput(formOfRace(race))).toEqual({
      horseKey: 'sample-star',
      race: 'Sample Cup',
      racecourse: 'Meydan',
      date: '2026-12-23',
      time: '19:30',
      metres: '1600',
      raceClass: 'Handicap',
    });
  });

  it('leaves the optional boxes empty when the race has none', () => {
    const bare = { ...race, time: undefined, metres: undefined, raceClass: undefined };
    expect(asInput(formOfRace(bare))).toMatchObject({ time: undefined, metres: '', raceClass: '' });
  });
});

describe('sameRaceForm', () => {
  const start = formOfRace(race);

  it('is true before anything changes, and with only spaces added', () => {
    expect(sameRaceForm(start, { ...start })).toBe(true);
    expect(sameRaceForm(start, { ...start, race: ' Sample Cup ' })).toBe(true);
  });

  it('is false once a box says something else', () => {
    expect(sameRaceForm(start, { ...start, raceClass: 'Group 3' })).toBe(false);
    expect(sameRaceForm(start, { ...start, time: undefined })).toBe(false);
    expect(sameRaceForm(start, { ...start, horseKey: 'other-horse' })).toBe(false);
    expect(sameRaceForm(start, EMPTY_RACE_FORM)).toBe(false);
  });
});
