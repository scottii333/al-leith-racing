import { readFileSync } from 'node:fs';
import { SLUG } from '../../content/slug.js';
import { SEED_HORSES, SEED_TRAINERS, SEED_WINS } from './content-seed.data.js';

// The app's bundled snapshot and photos find a trainer or a win by slug, so the seed must make the very same slugs.
type Snapshot = {
  trainers: {
    id: string;
    slug: string;
    fullName: string;
    country: string;
    position: number;
    horseIds: string[];
  }[];
  horses: { id: string; slug: string }[];
  wins: {
    slug: string;
    raceDate: string;
    raceNameEn: string;
    odds: string | null;
    horseId: string;
    trainerIds: string[];
  }[];
};
const snapshot = JSON.parse(
  readFileSync(
    new URL(
      '../../../../mobile/src/lib/content/snapshot.json',
      import.meta.url,
    ),
    'utf8',
  ),
) as Snapshot;
const horseSlug = new Map(snapshot.horses.map((h) => [h.id, h.slug]));
const trainerSlug = new Map(snapshot.trainers.map((t) => [t.id, t.slug]));

describe('the content seed against the app snapshot', () => {
  it('has well-formed slugs, none twice', () => {
    for (const list of [SEED_TRAINERS, SEED_HORSES, SEED_WINS]) {
      const slugs = list.map((item) => item.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
      for (const slug of slugs) expect(slug).toMatch(SLUG);
    }
  });

  it('makes the same trainers, with the same slugs, names, countries and places', () => {
    expect(
      SEED_TRAINERS.map((t) => [
        t.slug,
        t.fullName,
        t.country,
        t.position,
      ]).sort(),
    ).toEqual(
      snapshot.trainers
        .map((t) => [t.slug, t.fullName, t.country, t.position])
        .sort(),
    );
  });

  it('gives each trainer the same horses in the same order', () => {
    for (const mine of snapshot.trainers) {
      const seed = SEED_TRAINERS.find((t) => t.slug === mine.slug);
      expect(seed?.horseSlugs).toEqual(
        mine.horseIds.map((id) => horseSlug.get(id)),
      );
    }
  });

  it('makes the same horses', () => {
    expect(SEED_HORSES.map((h) => h.slug).sort()).toEqual(
      snapshot.horses.map((h) => h.slug).sort(),
    );
  });

  it('makes the same wins, with the same slugs, days, horses and trainers', () => {
    expect(SEED_WINS.map((w) => w.slug).sort()).toEqual(
      snapshot.wins.map((w) => w.slug).sort(),
    );
    for (const mine of snapshot.wins) {
      const seed = SEED_WINS.find((w) => w.slug === mine.slug);
      expect(seed?.raceDate).toBe(mine.raceDate);
      expect(seed?.raceNameEn).toBe(mine.raceNameEn);
      expect(seed?.odds).toBe(mine.odds);
      expect(seed?.horseSlug).toBe(horseSlug.get(mine.horseId));
      expect(seed?.trainerSlugs).toEqual(
        mine.trainerIds.map((id) => trainerSlug.get(id)),
      );
    }
  });
});
