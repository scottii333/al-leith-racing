import { loadRace, loadUpcomingRaces, readRacePage } from '@/lib/api/races';
import { removeRace } from '@/lib/api/remove-race';
import { addRace, editRace, toRaceEntry } from '@/lib/api/trainer-races';

import samples from '../../../../../backend/samples/races.json';

import { sampleBook, sampleId } from './sample-book';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const { answerOf, ask, unread } = sampleBook(samples);

const trainer = { trainerId: sampleId(2), trainerName: 'Thomas Trainer' };
const full = {
  ...trainer,
  key: sampleId(61),
  horse: 'Full Star',
  horseSlug: 'full-star',
  race: 'The Sample Cup',
  racecourse: 'Meydan',
  date: '2026-06-20',
  time: '18:05',
  metres: 1400,
  raceClass: 'Group 3',
};
const bare = {
  ...trainer,
  key: sampleId(62),
  horse: 'Bare Moon',
  horseSlug: 'bare-moon',
  race: 'The Plain Race',
  racecourse: 'Al Ain',
  date: '2026-06-21',
};
const newRace = {
  horseId: sampleId(11),
  race: 'The Sample Stakes',
  racecourse: 'Jebel Ali',
  date: '2026-07-10',
  time: '19:30',
  metres: 1600,
  raceClass: 'Listed',
};

describe('races, as our server answers them', () => {
  it('reads the races, page after page', async () => {
    await expect(ask('the races', ({ call }) => loadUpcomingRaces(call))).resolves.toEqual([
      full,
      bare,
    ]);
    const first = readRacePage(answerOf('the races, a page with more'));
    expect(first?.races).toEqual([full]);
    // The address of the next page carries this cursor, so our server took it.
    expect(samples['the races, the next page'].request.path).toContain(`after=${first?.next}`);
    expect(readRacePage(answerOf('the races, the next page'))).toEqual({ races: [bare] });
  });

  it('reads one race, and one that is gone', async () => {
    await expect(ask('one race', ({ call }) => loadRace(call, full.key))).resolves.toEqual(full);
    await expect(
      ask('a race that is gone', ({ call }) => loadRace(call, sampleId(69))),
    ).resolves.toBeNull();
  });
});

describe('races, as our server takes them', () => {
  it('adds a race with every box, and with only what is required', async () => {
    await expect(
      ask('add a race', ({ call }) => addRace(toRaceEntry(newRace), call)),
    ).resolves.toBe('added');
    const least = {
      horseId: sampleId(12),
      race: 'The Other Race',
      racecourse: 'Abu Dhabi',
      date: '2026-07-11',
    };
    await expect(
      ask('add a race with only what is required', ({ call }) => addRace(toRaceEntry(least), call)),
    ).resolves.toBe('added');
  });

  it('says when the race is there already, and when the horse is unknown', async () => {
    await expect(
      ask('add the same race again', ({ call }) => addRace(toRaceEntry(newRace), call)),
    ).resolves.toBe('duplicate');
    const unknown = toRaceEntry({ ...newRace, horseId: sampleId(19) });
    await expect(
      ask('add a race for an unknown horse', ({ call }) => addRace(unknown, call)),
    ).resolves.toBe('horse-not-found');
  });

  it('edits and removes a race', async () => {
    const changed = toRaceEntry({ ...newRace, race: 'The Sample Trophy' });
    await expect(ask('edit a race', ({ call }) => editRace(full.key, changed, call))).resolves.toBe(
      'saved',
    );
    await expect(ask('remove a race', ({ call }) => removeRace(bare.key, call))).resolves.toBe(
      'removed',
    );
  });
});

it('reads every sample', () => expect(unread()).toEqual([]));
