import type { TeamKey } from '@/lib/data/team';
import type { TrainerRace } from '@/lib/data/trainer-races';

import { filterRaces, type RaceSort, sortRaces } from './race-filter';

const today = '2026-11-14';
const race = (key: string, trainer: TeamKey, date: string, extra: Partial<TrainerRace> = {}) =>
  ({
    key,
    trainer,
    horseKey: key,
    horse: `Horse ${key}`,
    race: 'Sample race',
    racecourse: 'Meydan',
    date,
    ...extra,
  }) as TrainerRace;

const cintra = race('vercors', 'cintra', '2026-11-20', { horse: 'Vercors' });
const burke = race('yechance', 'burke', '2026-12-01', { racecourse: 'Newbury' });
const watson = race('lamar', 'watson', '2026-11-20', { time: '13:00', race: 'Al Garhoud Sprint' });
const past = race('old', 'burke', '2026-11-01');
const races = [cintra, burke, watson, past];
const names: Record<string, string> = {
  burke: 'Karl Burke',
  cintra: 'Antonio Cintra',
  watson: 'Doug Watson',
};
const trainerName = (key: TeamKey) => names[key] ?? key;
const keys = (list: readonly TrainerRace[]) => list.map((item) => item.key);

describe('the owner Races filter', () => {
  it("keeps every trainer's races from today on when no trainer is chosen", () => {
    expect(keys(filterRaces(races, { trainers: [], query: '' }, trainerName, today))).toEqual([
      'vercors',
      'yechance',
      'lamar',
    ]);
  });

  it('keeps only the chosen trainers', () => {
    expect(
      keys(filterRaces(races, { trainers: ['burke', 'watson'], query: '' }, trainerName, today)),
    ).toEqual(['yechance', 'lamar']);
  });

  it('searches the trainer, the horse, the race and the racecourse', () => {
    const search = (query: string) =>
      keys(filterRaces(races, { trainers: [], query }, trainerName, today));
    expect(search('karl')).toEqual(['yechance']);
    expect(search('vercors')).toEqual(['vercors']);
    expect(search('garhoud')).toEqual(['lamar']);
    expect(search('newbury')).toEqual(['yechance']);
    expect(search('nothing like this')).toEqual([]);
  });
});

describe('sorting races', () => {
  const team: TeamKey[] = ['burke', 'cintra', 'watson'];
  const order = (sort: RaceSort) => keys(sortRaces([cintra, burke, watson], sort, team));

  it('sorts soonest first, with a race that has a time before one without on the same day', () => {
    expect(order('soonest')).toEqual(['lamar', 'vercors', 'yechance']);
  });

  it('sorts latest first, and by trainer in team order', () => {
    expect(order('latest')).toEqual(['yechance', 'vercors', 'lamar']);
    expect(order('trainer')).toEqual(['yechance', 'vercors', 'lamar']);
    const watsonFirst: TeamKey[] = ['watson', 'cintra', 'burke'];
    expect(keys(sortRaces([cintra, burke, watson], 'trainer', watsonFirst))).toEqual([
      'lamar',
      'vercors',
      'yechance',
    ]);
  });

  it('does not change the list it was given', () => {
    const given = [cintra, burke, watson];
    sortRaces(given, 'latest', team);
    expect(given).toEqual([cintra, burke, watson]);
  });
});
