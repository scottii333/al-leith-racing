import rawSnapshot from '@/lib/content/snapshot.json';
import { readContent } from '@/lib/content/read-content';
import { SEED_TRAINER_PHOTOS, SEED_WIN_PHOTOS } from '@/lib/content/seed-photos';
import { LEGACY_TRAINER_SLUGS, LEGACY_WIN_SLUGS } from '@/lib/content/legacy-keys';
import { SNAPSHOT } from '@/lib/content/snapshot';

describe('the bundled snapshot', () => {
  it('is a good answer: the reader leaves nothing out', () => {
    const raw = rawSnapshot as { trainers: unknown[]; horses: unknown[]; wins: unknown[] };
    expect(SNAPSHOT.trainers.length).toBeGreaterThan(0);
    expect(SNAPSHOT.wins.length).toBeGreaterThan(0);
    expect(SNAPSHOT.trainers).toHaveLength(raw.trainers.length);
    expect(SNAPSHOT.horses).toHaveLength(raw.horses.length);
    expect(SNAPSHOT.wins).toHaveLength(raw.wins.length);
    expect(readContent(rawSnapshot)).toEqual(SNAPSHOT);
  });

  it('holds every trainer with their words in both languages', () => {
    for (const trainer of SNAPSHOT.trainers) {
      expect(trainer.fullName).toBeTruthy();
      expect(trainer.fullNameAr).toBeTruthy();
      expect(Boolean(trainer.bioEn)).toBe(Boolean(trainer.bioAr));
    }
  });

  it('points every trainer and win at horses and trainers that are in it', () => {
    const horses = new Set(SNAPSHOT.horses.map((horse) => horse.id));
    const trainers = new Set(SNAPSHOT.trainers.map((trainer) => trainer.id));
    for (const trainer of SNAPSHOT.trainers) {
      for (const id of trainer.horseIds) expect(horses.has(id)).toBe(true);
    }
    for (const win of SNAPSHOT.wins) {
      expect(horses.has(win.horseId)).toBe(true);
      for (const id of win.trainerIds) expect(trainers.has(id)).toBe(true);
    }
  });

  it('holds its wins newest first, with the words in both languages', () => {
    const dates = SNAPSHOT.wins.map((win) => win.raceDate);
    expect(dates).toEqual([...dates].sort().reverse());
    for (const win of SNAPSHOT.wins) {
      expect(win.raceNameEn).toBeTruthy();
      expect(win.raceNameAr).toBeTruthy();
    }
  });

  it('has a bundled photo for every win and a second one only where the win has its words', () => {
    for (const win of SNAPSHOT.wins) {
      const seed = SEED_WIN_PHOTOS[win.slug];
      expect(seed?.photo).toBeTruthy();
      if (seed?.newsPhoto) expect(win.newsPhotoAltEn).toBeTruthy();
    }
  });

  it('bundles photos only for trainers and wins that are in it', () => {
    const trainers = new Set(SNAPSHOT.trainers.map((trainer) => trainer.slug));
    const wins = new Set(SNAPSHOT.wins.map((win) => win.slug));
    for (const slug of Object.keys(SEED_TRAINER_PHOTOS)) expect(trainers.has(slug)).toBe(true);
    for (const slug of Object.keys(SEED_WIN_PHOTOS)) expect(wins.has(slug)).toBe(true);
  });

  it('finds the bundled photo of every trainer by address, except the one trainer who has none', () => {
    const without = SNAPSHOT.trainers
      .filter((trainer) => !SEED_TRAINER_PHOTOS[trainer.slug])
      .map((trainer) => trainer.slug);
    expect(without).toEqual(['ahmed-al-mehairbi']);
  });

  it('has an address for every older key of a trainer or a win', () => {
    for (const slug of Object.values(LEGACY_TRAINER_SLUGS)) {
      expect(SNAPSHOT.trainers.some((one) => one.slug === slug)).toBe(true);
    }
    for (const slug of Object.values(LEGACY_WIN_SLUGS)) {
      expect(SNAPSHOT.wins.some((one) => one.slug === slug)).toBe(true);
    }
  });

  it('holds the stable numbers', () => {
    const facts = SNAPSHOT.stableFacts;
    expect(facts.winsTotal).toBe(facts.uae.wins + facts.europe.franceWins + facts.europe.ukWins);
    expect(facts.horsesTotal).toBeGreaterThan(0);
    expect(facts.uae.prizeAed).toBeGreaterThan(0);
  });

  it('has a different address for every trainer, horse and win', () => {
    for (const list of [SNAPSHOT.trainers, SNAPSHOT.horses, SNAPSHOT.wins]) {
      expect(new Set(list.map((item) => item.slug)).size).toBe(list.length);
      expect(new Set(list.map((item) => item.id)).size).toBe(list.length);
    }
  });
});
