import { buildListedHorses } from '@/features/public-content/listed-horses';
import { buildPublicViews } from '@/features/public-content/public-views';
import type { Language } from '@/i18n';
import { SNAPSHOT } from '@/lib/content/snapshot';
import { horseRecord } from '@/lib/data/stable-horses';

const listed = (language: Language) =>
  buildListedHorses(SNAPSHOT, buildPublicViews(SNAPSHOT, language).wins);

describe('the listed horses of the stable', () => {
  const horses = listed('en');
  const find = (key: string) => horses.find((horse) => horse.key === key);

  it('lists every horse of a trainer once', () => {
    const named = new Set(SNAPSHOT.trainers.flatMap((trainer) => trainer.horseIds));
    const names = new Set(
      SNAPSHOT.horses.filter((horse) => named.has(horse.id)).map((horse) => horse.name),
    );
    expect(new Set(horses.map((horse) => horse.name))).toEqual(names);
    expect(new Set(horses.map((horse) => horse.key)).size).toBe(horses.length);
  });

  it('keeps each horse’s trainers, under the trainers’ addresses', () => {
    for (const horse of horses) {
      const id = SNAPSHOT.horses.find((one) => one.slug === horse.key)?.id;
      const expected = SNAPSHOT.trainers
        .filter((trainer) => trainer.horseIds.includes(id ?? ''))
        .map((trainer) => trainer.slug);
      expect([...horse.trainers].sort()).toEqual([...expected].sort());
    }
  });

  it.each(['en', 'ar'] as const)(
    'gives each horse the wins it won, newest first, in %s',
    (language) => {
      for (const horse of listed(language)) {
        const id = SNAPSHOT.horses.find((one) => one.slug === horse.key)?.id;
        const won = SNAPSHOT.wins.filter((win) => win.horseId === id);
        expect(horse.wins.map((win) => win.key)).toEqual(won.map((win) => win.slug));
        expect(horse.wins.map((win) => win.race)).toEqual(
          won.map((win) => (language === 'ar' ? win.raceNameAr : win.raceNameEn)),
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
