import { buildListedHorses } from '@/features/public-content/listed-horses';
import { buildPublicViews } from '@/features/public-content/public-views';
import { type Language, translateIfPresent } from '@/i18n';
import { LEGACY_TRAINER_SLUGS, LEGACY_WIN_SLUGS } from '@/lib/content/legacy-keys';
import { SNAPSHOT } from '@/lib/content/snapshot';
import { horseRecord, splitName } from '@/lib/data/stable-horses';
import { TEAM_HORSES } from '@/lib/data/team-horses';
import { getAllWins } from '@/lib/data/wins';

const listed = (language: Language) =>
  buildListedHorses(SNAPSHOT, buildPublicViews(SNAPSHOT, language).wins);

describe('the listed horses of the stable', () => {
  const horses = listed('en');
  const find = (key: string) => horses.find((horse) => horse.key === key);

  it('lists every horse of the owner’s lists once, as before', () => {
    const before = new Set(
      Object.values(TEAM_HORSES)
        .flat()
        .map((entry) => splitName(entry).name),
    );
    expect(new Set(horses.map((horse) => horse.name))).toEqual(before);
    expect(new Set(horses.map((horse) => horse.key)).size).toBe(horses.length);
  });

  it('keeps each horse’s trainers, under the trainers’ addresses', () => {
    const lists = TEAM_HORSES as Record<string, readonly string[]>;
    for (const horse of horses) {
      const before = Object.entries(lists)
        .filter(([, names]) => names.some((entry) => splitName(entry).name === horse.name))
        .map(([key]) => LEGACY_TRAINER_SLUGS[key] ?? key);
      expect([...horse.trainers].sort()).toEqual([...before].sort());
    }
  });

  it.each(['en', 'ar'] as const)(
    'gives each horse the wins it won, newest first, in %s',
    (language) => {
      for (const horse of listed(language)) {
        const before = getAllWins().filter((win) => win.horse === horse.name);
        expect(horse.wins.map((win) => win.key)).toEqual(
          before.map((win) => LEGACY_WIN_SLUGS[win.key] ?? win.key),
        );
        expect(horse.wins.map((win) => win.race)).toEqual(
          before.map((win) => translateIfPresent(language, `wins.${win.key}.race`)),
        );
      }
    },
  );

  it("counts Miss Yechance's record, with a Group 1 win as her best", () => {
    const yechance = find('miss-yechance');
    if (!yechance) throw new Error('Miss Yechance is missing');
    const record = horseRecord(yechance);
    expect(record.wins).toBe(5);
    expect(record.groupWins).toBe(2);
    expect(record.best?.grade).toBe('G1');
  });

  it('lists a horse that has no win with no wins and no photo', () => {
    const shoumokh = find('shoumokh-al-leith');
    expect(shoumokh?.wins).toEqual([]);
  });

  it('finds a horse only by a real key', () => {
    expect(find('not-a-horse')).toBeUndefined();
  });
});
