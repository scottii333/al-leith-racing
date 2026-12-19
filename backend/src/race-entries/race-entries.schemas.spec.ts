import { uaeToday } from '../common/uae-date.js';
import { readDateCursor } from '../common/date-cursor.js';
import {
  createRaceEntrySchema,
  listRaceEntriesSchema,
} from './race-entries.schemas.js';

const race = {
  horseId: '01938a52-7c00-7000-8000-000000000001',
  raceName: ' Test Stakes ',
  racecourse: 'Meydan',
  raceDate: uaeToday(),
};

describe('createRaceEntrySchema (R7)', () => {
  it('accepts today, trims the words and drops an empty class', () => {
    const parsed = createRaceEntrySchema.parse({ ...race, raceClass: '  ' });
    expect(parsed.raceName).toBe('Test Stakes');
    expect(parsed.raceClass).toBeUndefined();
  });

  it('refuses a past date, a bad time, a distance out of range and a long name', () => {
    for (const change of [
      { raceDate: '2020-01-01' },
      { startTime: '25:00' },
      { metres: 7201 },
      { raceName: 'x'.repeat(121) },
    ]) {
      expect(
        createRaceEntrySchema.safeParse({ ...race, ...change }).success,
      ).toBe(false);
    }
  });
});

describe('createRaceEntrySchema hidden characters', () => {
  it('refuses a NUL, a direction override and a new line in a one-line field', () => {
    for (const change of [
      { raceName: 'Stakes\u0000' },
      { racecourse: 'Mey\u202edan' },
      { raceClass: 'G1\nG2' },
    ]) {
      expect(
        createRaceEntrySchema.safeParse({ ...race, ...change }).success,
      ).toBe(false);
    }
  });
});

describe('listRaceEntriesSchema (R8)', () => {
  it('reads one ticked trainer or several, and refuses a broken cursor', () => {
    const id = race.horseId;
    expect(listRaceEntriesSchema.parse({ trainerId: id }).trainerId).toEqual([
      id,
    ]);
    expect(
      listRaceEntriesSchema.parse({ trainerId: [id, id] }).trainerId,
    ).toEqual([id, id]);
    expect(
      listRaceEntriesSchema.safeParse({ after: 'not-a-cursor' }).success,
    ).toBe(false);
    expect(readDateCursor(`2027-01-15_${id}`)).toEqual({
      date: '2027-01-15',
      id,
    });
  });
});
