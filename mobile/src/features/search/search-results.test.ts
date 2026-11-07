import { getTeam } from '@/lib/data/team';
import { getAllWins } from '@/lib/data/wins';

import { filterResults, findResults, resultKey, searchChips } from './search-results';

// Plain English words, so the tests do not depend on the translation files.
const texts = {
  win: (win: { horse: string; key: string }) => [win.horse, win.key],
  member: (member: { key: string; knownFor: string }) => [member.key, member.knownFor],
};

describe('findResults', () => {
  it('finds nothing when nothing is typed', () => {
    expect(findResults('   ', getAllWins(), getTeam(), texts)).toEqual([]);
  });

  it('finds a horse’s wins and the trainer known for that horse, trainer first', () => {
    const results = findResults('yechance', getAllWins(), getTeam(), texts);
    expect(results[0]).toMatchObject({ kind: 'trainer', member: { key: 'burke' } });
    const wins = results.filter((result) => result.kind === 'win');
    expect(wins).toHaveLength(5);
  });

  it('ignores capital letters and finds every word typed', () => {
    expect(findResults('MISS YECHANCE', getAllWins(), getTeam(), texts)).toHaveLength(6);
    expect(findResults('miss nobody', getAllWins(), getTeam(), texts)).toHaveLength(0);
  });
});

describe('filterResults and searchChips', () => {
  const results = findResults('yechance', getAllWins(), getTeam(), texts);

  it('keeps only the kind a chip asks for', () => {
    expect(filterResults(results, 'all')).toHaveLength(6);
    expect(filterResults(results, 'win')).toHaveLength(5);
    expect(filterResults(results, 'trainer')).toHaveLength(1);
  });

  it('counts each chip and leaves out empty ones, but always keeps All', () => {
    expect(searchChips(results)).toEqual([
      { filter: 'all', count: 6 },
      { filter: 'win', count: 5 },
      { filter: 'trainer', count: 1 },
    ]);
    const onlyWins = findResults('buraak', getAllWins(), getTeam(), texts);
    expect(searchChips(onlyWins).map((chip) => chip.filter)).toEqual(['all', 'win']);
    expect(searchChips([])).toEqual([{ filter: 'all', count: 0 }]);
  });

  it('gives each result its own key', () => {
    const keys = results.map(resultKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
