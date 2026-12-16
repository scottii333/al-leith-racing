import type { ApiAnswer } from '@/lib/api/client';
import { ApiFailure } from '@/lib/api/client';
import { loadRace, loadUpcomingRaces, readRace, readRacePage } from '@/lib/api/races';

const row = {
  id: '01900000-0000-7000-8000-000000000001',
  raceName: 'Al Maktoum Challenge',
  racecourse: 'Meydan',
  raceDate: '2027-01-08',
  startTime: '19:30:00',
  metres: 1600,
  raceClass: 'Group 1',
  trainer: { id: 'trainer-1', fullName: 'Karl Burke' },
  horse: { id: 'horse-1', slug: 'miss-yechance', name: 'Miss Yechance' },
};

describe('readRace', () => {
  it('turns a server row into a race for the card', () => {
    expect(readRace(row)).toEqual({
      key: row.id,
      trainerId: 'trainer-1',
      trainerName: 'Karl Burke',
      horse: 'Miss Yechance',
      horseSlug: 'miss-yechance',
      race: 'Al Maktoum Challenge',
      racecourse: 'Meydan',
      date: '2027-01-08',
      time: '19:30',
      metres: 1600,
      raceClass: 'Group 1',
    });
  });

  it('leaves out the parts the trainer did not fill in', () => {
    const race = readRace({ ...row, startTime: null, metres: null, raceClass: null });
    expect(race).toMatchObject({ time: undefined, metres: undefined, raceClass: undefined });
  });

  it.each([
    ['no id', { ...row, id: undefined }],
    ['a blank race name', { ...row, raceName: '  ' }],
    ['a date that is not a day', { ...row, raceDate: '8 January' }],
    ['no trainer name', { ...row, trainer: { id: 'trainer-1' } }],
    ['no horse', { ...row, horse: null }],
    ['not an object', 'race'],
  ])('refuses a row with %s', (_, bad) => {
    expect(readRace(bad)).toBeUndefined();
  });

  it('drops a time that is not a clock time', () => {
    expect(readRace({ ...row, startTime: '7pm' })?.time).toBeUndefined();
  });
});

describe('readRacePage', () => {
  it('keeps the good rows when one row is broken', () => {
    expect(readRacePage({ items: [row, { id: 'x' }], next: null })?.races).toHaveLength(1);
  });

  it('refuses an answer that is not a page', () => {
    expect(readRacePage([row])).toBeUndefined();
    expect(readRacePage(null)).toBeUndefined();
  });
});

describe('loadUpcomingRaces', () => {
  const page = (items: unknown[], next: string | null): ApiAnswer => ({
    ok: true,
    data: { items, next },
  });

  it('follows the pages until there is no next one', async () => {
    const call = jest
      .fn()
      .mockResolvedValueOnce(page([row], '2027-01-08_abc'))
      .mockResolvedValueOnce(page([{ ...row, id: 'second' }], null));
    const races = await loadUpcomingRaces(call);
    expect(races.map((race) => race.key)).toEqual([row.id, 'second']);
    expect(call).toHaveBeenNthCalledWith(1, '/race-entries?limit=50');
    expect(call).toHaveBeenNthCalledWith(2, '/race-entries?limit=50&after=2027-01-08_abc');
  });

  it('stops after 10 pages, so a broken server cannot make it ask forever', async () => {
    const call = jest.fn().mockResolvedValue(page([row], 'again'));
    await loadUpcomingRaces(call);
    expect(call).toHaveBeenCalledTimes(10);
  });

  it('stops between pages once the load is cancelled, as at sign-out', async () => {
    const stop = new AbortController();
    const call = jest.fn(async () => {
      stop.abort();
      return page([row], 'page-2');
    });
    await expect(loadUpcomingRaces(call, stop.signal)).rejects.toThrow('cancelled');
    expect(call).toHaveBeenCalledTimes(1);
  });

  it('says why when our API gives nothing back', async () => {
    const call = jest.fn().mockResolvedValue({ ok: false, problem: 'network' });
    await expect(loadUpcomingRaces(call)).rejects.toEqual(new ApiFailure('network'));
  });

  it('treats an answer of the wrong shape as a server problem', async () => {
    const call = jest.fn().mockResolvedValue({ ok: true, data: 'not a page' });
    await expect(loadUpcomingRaces(call)).rejects.toMatchObject({ problem: 'unavailable' });
  });
});

describe('loadRace', () => {
  it('asks for one race by its id and reads it like a list row', async () => {
    const call = jest.fn().mockResolvedValue({ ok: true, data: row });
    const race = await loadRace(call, row.id);
    expect(call).toHaveBeenCalledWith(`/race-entries/${row.id}`);
    expect(race).toMatchObject({ key: row.id, horseSlug: 'miss-yechance', time: '19:30' });
  });

  it("is null when our server says not found: gone, or another trainer's (R3)", async () => {
    const call = jest.fn().mockResolvedValue({ ok: false, problem: 'not-found' });
    await expect(loadRace(call, row.id)).resolves.toBeNull();
  });

  it.each(['', 'sample-star', '../horses', `${row.id}/restore`])(
    'is null without asking for a link that is not a race id: %p',
    async (id) => {
      const call = jest.fn();
      await expect(loadRace(call, id)).resolves.toBeNull();
      expect(call).not.toHaveBeenCalled();
    },
  );

  it('says why when our API gives nothing back', async () => {
    const call = jest.fn().mockResolvedValue({ ok: false, problem: 'network' });
    await expect(loadRace(call, row.id)).rejects.toEqual(new ApiFailure('network'));
  });

  it('treats an answer of the wrong shape as a server problem', async () => {
    const call = jest.fn().mockResolvedValue({ ok: true, data: { id: row.id } });
    await expect(loadRace(call, row.id)).rejects.toMatchObject({ problem: 'unavailable' });
  });
});
