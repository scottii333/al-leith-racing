import { buildPublicViews } from '@/features/public-content/public-views';
import { SNAPSHOT } from '@/lib/content/snapshot';

import { filterResults, findResults, resultKey, searchChips } from './search-results';

const { wins: allWins, team: allTeam } = buildPublicViews(SNAPSHOT, 'en');

// The words Search matches on, as the screen writes them.
const texts = {
  win: (win: { horse: string; venue: string; race: string; category: string }) => [
    win.horse,
    win.venue,
    win.race,
    win.category,
  ],
  member: (member: { name: string; role: string; knownFor?: string }) => [
    member.name,
    member.role,
    member.knownFor ?? '',
  ],
};

describe('findResults', () => {
  it('finds nothing when nothing is typed', () => {
    expect(findResults('   ', allWins, allTeam, texts)).toEqual([]);
  });

  it('finds a horse’s wins and the trainer known for that horse, trainer first', () => {
    const results = findResults('yechance', allWins, allTeam, texts);
    expect(results[0]).toMatchObject({ kind: 'trainer', member: { key: 'karl-burke' } });
    const wins = results.filter((result) => result.kind === 'win');
    expect(wins).toHaveLength(5);
  });

  it('ignores capital letters and finds every word typed', () => {
    expect(findResults('MISS YECHANCE', allWins, allTeam, texts)).toHaveLength(6);
    expect(findResults('miss nobody', allWins, allTeam, texts)).toHaveLength(0);
  });
});

describe('filterResults and searchChips', () => {
  const results = findResults('yechance', allWins, allTeam, texts);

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
    const onlyWins = findResults('buraak', allWins, allTeam, texts);
    expect(searchChips(onlyWins).map((chip) => chip.filter)).toEqual(['all', 'win']);
    expect(searchChips([])).toEqual([{ filter: 'all', count: 0 }]);
  });

  it('gives each result its own key', () => {
    const keys = results.map(resultKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('search finds cards in each language', () => {
  const queries = {
    en: ['yechance', 'meydan', 'group', 'karl', 'vercors', 'handicap'],
    ar: ['ميدان'],
  } as const;

  it.each(['en', 'ar'] as const)('finds a card for every word tried, in %s', (language) => {
    const { wins, team } = buildPublicViews(SNAPSHOT, language);
    for (const query of queries[language]) {
      const found = findResults(query, wins, team, texts);
      expect({ query, found: found.length > 0 }).toEqual({ query, found: true });
    }
  });
});
