import type { UpcomingRace } from '@/lib/api/races';

import { filterRaces, type RaceSort, sortRaces, trainersIn } from './race-filter';

const today = '2026-11-14';
const race = (key: string, trainerName: string, date: string, extra: Partial<UpcomingRace> = {}) =>
  ({
    key,
    trainerId: `id-${trainerName}`,
    trainerName,
    horse: `Horse ${key}`,
    race: 'Sample race',
    racecourse: 'Meydan',
    date,
    ...extra,
  }) satisfies UpcomingRace;

const cintra = race('vercors', 'Antonio Cintra', '2026-11-20', { horse: 'Vercors' });
const burke = race('yechance', 'Karl Burke', '2026-12-01', { racecourse: 'Newbury' });
const watson = race('lamar', 'Doug Watson', '2026-11-20', {
  time: '13:00',
  race: 'Al Garhoud Sprint',
});
const past = race('old', 'Karl Burke', '2026-11-01');
const races = [cintra, burke, watson, past];
const keys = (list: readonly UpcomingRace[]) => list.map((item) => item.key);

describe('the owner Races filter', () => {
  it("keeps every trainer's races from today on when no trainer is chosen", () => {
    expect(keys(filterRaces(races, { trainers: [], query: '' }, today))).toEqual([
      'vercors',
      'yechance',
      'lamar',
    ]);
  });

  it('keeps only the chosen trainer accounts', () => {
    const chosen = ['id-Karl Burke', 'id-Doug Watson'];
    expect(keys(filterRaces(races, { trainers: chosen, query: '' }, today))).toEqual([
      'yechance',
      'lamar',
    ]);
  });

  it('searches the trainer, the horse, the race and the racecourse', () => {
    const search = (query: string) => keys(filterRaces(races, { trainers: [], query }, today));
    expect(search('karl')).toEqual(['yechance']);
    expect(search('vercors')).toEqual(['vercors']);
    expect(search('garhoud')).toEqual(['lamar']);
    expect(search('newbury')).toEqual(['yechance']);
    expect(search('nothing like this')).toEqual([]);
  });
});

describe('the trainers to tick', () => {
  it('lists each trainer with races once, A to Z', () => {
    expect(trainersIn(races)).toEqual([
      { id: 'id-Antonio Cintra', name: 'Antonio Cintra' },
      { id: 'id-Doug Watson', name: 'Doug Watson' },
      { id: 'id-Karl Burke', name: 'Karl Burke' },
    ]);
  });

  it('lists nobody when there are no races', () => {
    expect(trainersIn([])).toEqual([]);
  });
});

describe('sorting races', () => {
  const order = (sort: RaceSort) => keys(sortRaces([cintra, burke, watson], sort));

  it('sorts soonest first, with a race that has a time before one without on the same day', () => {
    expect(order('soonest')).toEqual(['lamar', 'vercors', 'yechance']);
  });

  it('sorts latest first, and by trainer A to Z', () => {
    expect(order('latest')).toEqual(['yechance', 'vercors', 'lamar']);
    expect(order('trainer')).toEqual(['vercors', 'lamar', 'yechance']);
  });

  it('does not change the list it was given', () => {
    const given = [cintra, burke, watson];
    sortRaces(given, 'latest');
    expect(given).toEqual([cintra, burke, watson]);
  });
});
