import type { ContentTrainer, TrainerCountry } from '@/lib/api/admin-content-trainers';

import {
  changedCountries,
  groupByCountry,
  matchTrainers,
  moveId,
  ordersOf,
  shownName,
} from './trainer-list';

const make = (
  id: string,
  country: TrainerCountry,
  extra: Partial<ContentTrainer> = {},
): ContentTrainer => ({
  id,
  fullName: `Name ${id}`,
  fullNameAr: `اسم ${id}`,
  country,
  horseIds: [],
  hidden: false,
  version: 1,
  ...extra,
});

const TRAINERS = [
  make('a', 'uae', { fullName: 'Antonio Cintra', knownFor: 'Vercors' }),
  make('b', 'uae', { hidden: true }),
  make('c', 'france', { fullName: 'François Monfort' }),
  make('d', 'uk'),
  make('e', 'uae'),
];

describe('matchTrainers', () => {
  it('finds by name, accents ignored, by the Arabic name and by the horse', () => {
    expect(matchTrainers(TRAINERS, 'francois').map((t) => t.id)).toEqual(['c']);
    expect(matchTrainers(TRAINERS, 'vercors').map((t) => t.id)).toEqual(['a']);
    expect(matchTrainers(TRAINERS, 'اسم d').map((t) => t.id)).toEqual(['d']);
  });

  it('gives everyone for nothing typed and no one for a stranger', () => {
    expect(matchTrainers(TRAINERS, '  ')).toHaveLength(5);
    expect(matchTrainers(TRAINERS, 'zed')).toEqual([]);
  });
});

describe('groupByCountry', () => {
  it('uses the Team page order and keeps our server order inside', () => {
    expect(groupByCountry(TRAINERS).map((g) => [g.country, g.trainers.map((t) => t.id)])).toEqual([
      ['uae', ['a', 'b', 'e']],
      ['france', ['c']],
      ['uk', ['d']],
    ]);
  });

  it('leaves out a country with no one', () => {
    expect(groupByCountry([make('x', 'uk')]).map((g) => g.country)).toEqual(['uk']);
  });
});

describe('shownName', () => {
  it('is Arabic in the Arabic app and English otherwise', () => {
    expect(shownName(make('a', 'uae', { fullName: 'Antonio Cintra' }), 'en')).toBe(
      'Antonio Cintra',
    );
    expect(shownName(make('a', 'uae'), 'ar')).toBe('اسم a');
  });
});

describe('orders', () => {
  it('lists only the shown trainers of each country', () => {
    expect(ordersOf(TRAINERS)).toEqual({ uae: ['a', 'e'], france: ['c'], uk: ['d'] });
  });

  it('moves one id to a new place, and a place past either end is the end', () => {
    expect(moveId(['a', 'b', 'c'], 'a', 2)).toEqual(['b', 'c', 'a']);
    expect(moveId(['a', 'b', 'c'], 'c', 0)).toEqual(['c', 'a', 'b']);
    expect(moveId(['a', 'b', 'c'], 'b', 9)).toEqual(['a', 'c', 'b']);
    expect(moveId(['a', 'b', 'c'], 'b', -3)).toEqual(['b', 'a', 'c']);
    expect(moveId(['a', 'b'], 'zzz', 0)).toEqual(['a', 'b']);
  });

  it('names the countries whose order changed', () => {
    const saved = ordersOf(TRAINERS);
    expect(changedCountries(saved, saved)).toEqual([]);
    expect(changedCountries({ ...saved, uae: ['e', 'a'] }, saved)).toEqual(['uae']);
    expect(changedCountries({ ...saved, uk: [], uae: ['e', 'a'] }, saved)).toEqual(['uae', 'uk']);
  });
});
