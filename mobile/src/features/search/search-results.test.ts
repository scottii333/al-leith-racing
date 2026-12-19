import { buildPublicViews } from '@/features/public-content/public-views';
import { translateIfPresent } from '@/i18n';
import { SNAPSHOT } from '@/lib/content/snapshot';
import { getTeam } from '@/lib/data/team';
import { getAllWins } from '@/lib/data/wins';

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

describe('search finds what it found before the content came from our server', () => {
  const queries = ['yechance', 'meydan', 'group', 'karl', 'vercors', 'handicap', 'ميدان', 'ميس'];

  it.each(['en', 'ar'] as const)('finds the same cards, in %s', (language) => {
    const { wins, team } = buildPublicViews(SNAPSHOT, language);
    const words = (key: string, name: string) =>
      translateIfPresent(language, `${key}.${name}`) ?? '';
    const oldTexts = {
      win: (win: { horse: string; key: string }) => [
        win.horse,
        words(`wins.${win.key}`, 'venue'),
        words(`wins.${win.key}`, 'race'),
        words(`wins.${win.key}`, 'category'),
      ],
      member: (member: { key: string; knownFor?: string }) => [
        words(`team.members.${member.key}`, 'name'),
        words(`team.members.${member.key}`, 'role'),
        member.knownFor ?? '',
      ],
    };
    // The old lists only need their key, horse and trainer's horse, which the old words are looked up by.
    const oldWins = getAllWins() as unknown as typeof wins;
    const oldTeam = getTeam() as unknown as typeof team;
    let found = 0;
    for (const query of queries) {
      const before = findResults(query, oldWins, oldTeam, oldTexts);
      const now = findResults(query, wins, team, texts);
      found += now.length;
      expect({ query, kinds: now.map((result) => result.kind) }).toEqual({
        query,
        kinds: before.map((result) => result.kind),
      });
      expect(
        now.map((result) => (result.kind === 'win' ? result.win.race : result.member.name)),
      ).toEqual(
        before.map((result) =>
          result.kind === 'win'
            ? words(`wins.${result.win.key}`, 'race')
            : words(`team.members.${result.member.key}`, 'name'),
        ),
      );
    }
    expect(found).toBeGreaterThan(0);
  });
});
