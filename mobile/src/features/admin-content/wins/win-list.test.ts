import type { AdminChoice, AdminWin } from '@/lib/api/admin-content-wins';

import { filterWins, horseNameOf, seasonsOf } from './win-list';

const horses: AdminChoice[] = [
  { id: 'h1', name: 'Miss Yechance', hidden: false },
  { id: 'h2', name: 'Al Leith', hidden: false },
];
const win = (id: string, raceDate: string, horseId: string, hidden = false): AdminWin =>
  ({
    id,
    raceDate,
    horseId,
    hidden,
    raceNameEn: id === 'a' ? 'Prix de l\u2019Abbaye' : 'Maiden',
    raceNameAr: 'سباق',
    racecourseEn: 'Meydan',
    racecourseAr: 'ميدان',
  }) as AdminWin;
const wins = [
  win('a', '2026-12-12', 'h1'),
  win('b', '2026-11-04', 'h2', true),
  win('c', '2025-07-16', 'h1'),
];

describe('filterWins', () => {
  it('keeps the order our server sent and shows all by default', () => {
    expect(filterWins(wins, horses, 'all', '').map((one) => one.id)).toEqual(['a', 'b', 'c']);
  });

  it('shows only the shown or only the hidden ones', () => {
    expect(filterWins(wins, horses, 'shown', '').map((one) => one.id)).toEqual(['a', 'c']);
    expect(filterWins(wins, horses, 'hidden', '').map((one) => one.id)).toEqual(['b']);
  });

  it('finds a win by its horse, race or racecourse, in either language', () => {
    expect(filterWins(wins, horses, 'all', 'yechance').map((one) => one.id)).toEqual(['a', 'c']);
    expect(filterWins(wins, horses, 'all', 'abbaye').map((one) => one.id)).toEqual(['a']);
    expect(filterWins(wins, horses, 'all', 'ميدان')).toHaveLength(3);
    expect(filterWins(wins, horses, 'all', 'zed')).toEqual([]);
  });
});

describe('seasonsOf', () => {
  it('groups by the year of the race, in the order given', () => {
    expect(seasonsOf(wins).map((season) => [season.year, season.wins.length])).toEqual([
      ['2026', 2],
      ['2025', 1],
    ]);
    expect(seasonsOf([])).toEqual([]);
  });
});

describe('horseNameOf', () => {
  it('names the horse, or nothing for one that is not listed', () => {
    expect(horseNameOf(wins[0]!, horses)).toBe('Miss Yechance');
    expect(horseNameOf(win('z', '2026-01-01', 'unknown'), horses)).toBe('');
  });
});
