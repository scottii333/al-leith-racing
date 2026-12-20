import { SNAPSHOT } from '@/lib/content/snapshot';

import { filterChips, filterWins, groupBySeason } from './wins-filter';

const all = SNAPSHOT.wins.map((win) => ({
  isoDate: win.raceDate,
  country: win.country,
  grade: win.grade ?? undefined,
}));
const count = (test: (win: (typeof all)[number]) => boolean) => all.filter(test).length;

describe('filterWins', () => {
  it('keeps every win for "all"', () => {
    expect(filterWins(all, 'all')).toHaveLength(all.length);
  });

  it('keeps only Group races', () => {
    const group = filterWins(all, 'group');
    expect(group).toHaveLength(count((win) => win.grade !== undefined));
    expect(group.length).toBeGreaterThan(0);
    expect(group.every((win) => win.grade)).toBe(true);
  });

  it('keeps one country', () => {
    const uk = filterWins(all, 'uk');
    expect(uk.length).toBeGreaterThan(0);
    expect(uk.every((win) => win.country === 'uk')).toBe(true);
  });
});

describe('filterChips', () => {
  it('counts every chip from the list, so the numbers always match', () => {
    const counts = Object.fromEntries(filterChips(all).map((chip) => [chip.filter, chip.count]));
    expect(counts.all).toBe(all.length);
    expect(counts.group).toBe(count((win) => win.grade !== undefined));
    expect(counts.uae).toBe(count((win) => win.country === 'uae'));
    expect(counts.uk).toBe(count((win) => win.country === 'uk'));
  });
});

describe('groupBySeason', () => {
  it('splits the wins by year, newest year first, keeping the order within a year', () => {
    const seasons = groupBySeason(all);
    const years = seasons.map((season) => season.year);
    expect(years).toEqual([...years].sort().reverse());
    expect(seasons.reduce((total, season) => total + season.wins.length, 0)).toBe(all.length);
    for (const season of seasons) {
      expect(season.wins.every((win) => win.isoDate.startsWith(season.year))).toBe(true);
    }
    expect(seasons[0]?.wins[0]).toBe(all[0]);
  });
});
