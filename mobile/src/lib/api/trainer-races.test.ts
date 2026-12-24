import {
  addRace,
  editRace,
  listsToRefresh,
  ownRacesQuery,
  type RaceEntry,
  toRaceEntry,
} from '@/lib/api/trainer-races';
import type { CheckedRace } from '@/lib/data/trainer-races';

const checked: CheckedRace = {
  horseId: '01900000-0000-7000-8000-000000000002',
  race: 'Al Maktoum Challenge',
  racecourse: 'Meydan',
  date: '2027-01-08',
};

const entry: RaceEntry = {
  horseId: '01900000-0000-7000-8000-000000000002',
  raceName: 'Al Maktoum Challenge',
  racecourse: 'Meydan',
  raceDate: '2027-01-08',
};

describe('toRaceEntry', () => {
  it("puts the race in our server's words, with the horse's server id", () => {
    expect(toRaceEntry(checked)).toEqual({
      ...entry,
      startTime: undefined,
      metres: undefined,
      raceClass: undefined,
    });
  });

  it('keeps the optional time, distance and class under our server names', () => {
    const race = { ...checked, time: '19:30', metres: 2000, raceClass: 'Group 1' };
    expect(toRaceEntry(race)).toMatchObject({
      startTime: '19:30',
      metres: 2000,
      raceClass: 'Group 1',
    });
  });
});

describe('addRace', () => {
  it('sends exactly the race, with no trainer, so our server keeps it for the caller', async () => {
    const call = jest.fn().mockResolvedValue({ ok: true, data: { id: 'race-1' } });
    await expect(addRace(entry, call)).resolves.toBe('added');
    expect(call).toHaveBeenCalledWith('/race-entries', { post: entry });
  });

  it.each([
    ['conflict', 'duplicate'],
    ['not-found', 'horse-not-found'],
    ['signed-out', 'signed-out'],
    ['network', 'network'],
    ['no-pass', 'network'],
    ['unavailable', 'unavailable'],
    ['refused', 'refused'],
  ])('turns %s into %s', async (problem, result) => {
    const call = jest.fn().mockResolvedValue({ ok: false, problem });
    await expect(addRace(entry, call)).resolves.toBe(result);
  });
});

describe('editRace', () => {
  it('sends the whole race as a change to that race', async () => {
    const call = jest.fn().mockResolvedValue({ ok: true, data: { id: 'race-1' } });
    await expect(editRace('race-1', entry, call)).resolves.toBe('saved');
    expect(call).toHaveBeenCalledWith('/race-entries/race-1', { patch: entry });
  });

  it('keeps an odd id inside the path', async () => {
    const call = jest.fn().mockResolvedValue({ ok: true, data: {} });
    await editRace('a/b?c', entry, call);
    expect(call).toHaveBeenCalledWith('/race-entries/a%2Fb%3Fc', { patch: entry });
  });

  it.each([
    ['conflict', 'duplicate'],
    ['not-found', 'horse-not-found'],
    ['signed-out', 'signed-out'],
    ['network', 'network'],
    ['no-pass', 'network'],
    ['unavailable', 'unavailable'],
    ['refused', 'refused'],
  ])('turns %s into %s', async (problem, result) => {
    const call = jest.fn().mockResolvedValue({ ok: false, problem });
    await expect(editRace('race-1', entry, call)).resolves.toBe(result);
  });
});

describe('listsToRefresh', () => {
  it('asks for the races again after a save, and after "already added"', () => {
    expect(listsToRefresh('added')).toEqual(['races']);
    expect(listsToRefresh('duplicate')).toEqual(['races']);
  });

  it.each(['network', 'unavailable'] as const)(
    'asks for the races again after %s, since our server may have kept the race',
    (problem) => {
      expect(listsToRefresh(problem)).toEqual(['races']);
    },
  );

  it('asks for the horses again when our server does not know the horse', () => {
    expect(listsToRefresh('horse-not-found')).toEqual(['horses']);
  });

  it.each(['signed-out', 'refused', 'words'] as const)(
    'leaves the lists alone when our server refused the save with %s',
    (problem) => {
      expect(listsToRefresh(problem)).toEqual([]);
    },
  );
});

describe('ownRacesQuery', () => {
  it("asks for a trainer, under that trainer's own label", () => {
    expect(ownRacesQuery({ role: 'trainer', userId: 'trainer-1' })).toEqual({
      key: ['races', 'own', 'trainer-1'],
      on: true,
    });
  });

  it('keeps two trainers on the same phone under different labels', () => {
    const first = ownRacesQuery({ role: 'trainer', userId: 'trainer-1' }).key;
    const second = ownRacesQuery({ role: 'trainer', userId: 'trainer-2' }).key;
    expect(first).not.toEqual(second);
  });

  it('sits under "races", so a save refreshes it with every other races list', () => {
    expect(ownRacesQuery({ role: 'trainer', userId: 'trainer-1' }).key[0]).toBe('races');
  });

  it.each([
    ['an owner', { role: 'owner', userId: 'owner-1' } as const],
    ['the system admin', { role: 'system_admin', userId: 'admin-1' } as const],
    ['nobody signed in', undefined],
  ])('does not ask for %s', (_, session) => {
    expect(ownRacesQuery(session).on).toBe(false);
  });
});
