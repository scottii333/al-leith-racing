import { getAllWins } from './wins';
import { filterChips, filterWins, groupBySeason } from './wins-filter';

const all = getAllWins();

describe('filterWins', () => {
  it('keeps every win for "all"', () => {
    expect(filterWins(all, 'all')).toHaveLength(all.length);
  });

  it('keeps only Group races', () => {
    const group = filterWins(all, 'group');
    expect(group).toHaveLength(4);
    expect(group.every((win) => win.grade)).toBe(true);
  });

  it('keeps one country', () => {
    expect(filterWins(all, 'morocco').map((win) => win.horse)).toEqual(['Buraak']);
  });
});

describe('filterChips', () => {
  it('counts every chip from the list, so the numbers always match', () => {
    const counts = Object.fromEntries(filterChips(all).map((chip) => [chip.filter, chip.count]));
    expect(counts).toEqual({ all: 20, group: 4, uae: 10, uk: 5, france: 4, morocco: 1 });
  });
});

describe('groupBySeason', () => {
  it('splits the wins into 2026 and 2025, newest year first, newest win first', () => {
    const seasons = groupBySeason(all);
    expect(seasons.map((season) => [season.year, season.wins.length])).toEqual([
      ['2026', 16],
      ['2025', 4],
    ]);
    expect(seasons[0]?.wins[0]?.horse).toBe('Al Leith Warrior');
  });
});
