import { getTeam } from '@/lib/data/team';
import { getAllWins } from '@/lib/data/wins';
import { STABLE_STATS, OWNER_RESULTS } from '@/lib/data/stable-stats';
import { TEAM_HORSES } from '@/lib/data/team-horses';
import { splitName } from '@/lib/data/stable-horses';
import rawSnapshot from '@/lib/content/snapshot.json';
import { readContent } from '@/lib/content/read-content';
import { SEED_TRAINER_PHOTOS, SEED_WIN_PHOTOS } from '@/lib/content/seed-photos';
import { LEGACY_TRAINER_SLUGS, LEGACY_WIN_SLUGS } from '@/lib/content/legacy-keys';
import { SNAPSHOT } from '@/lib/content/snapshot';
import en from '@/messages/en.json';
import ar from '@/messages/ar.json';

type Words = Record<string, { name?: string; bio?: string; race?: string; detail?: string }>;
const memberWords = en.team.members as Words;
const memberWordsAr = ar.team.members as Words;
const winWords = en.wins as Words;
const winWordsAr = ar.wins as Words;

describe('the bundled snapshot', () => {
  it('is a good answer: the reader leaves nothing out', () => {
    const raw = rawSnapshot as { trainers: unknown[]; horses: unknown[]; wins: unknown[] };
    expect(SNAPSHOT.trainers).toHaveLength(raw.trainers.length);
    expect(SNAPSHOT.horses).toHaveLength(raw.horses.length);
    expect(SNAPSHOT.wins).toHaveLength(raw.wins.length);
    expect(readContent(rawSnapshot)).toEqual(SNAPSHOT);
  });

  it('holds every trainer the app shows today, with their words in both languages', () => {
    const team = getTeam();
    expect(SNAPSHOT.trainers).toHaveLength(team.length);
    for (const member of team) {
      const found = SNAPSHOT.trainers.find(
        (trainer) => trainer.fullName === memberWords[member.key]?.name,
      );
      expect(found).toMatchObject({
        country: member.country,
        knownFor: member.knownFor,
        fullNameAr: memberWordsAr[member.key]?.name,
        bioEn: memberWords[member.key]?.bio,
        bioAr: memberWordsAr[member.key]?.bio,
      });
      expect(Boolean(found && SEED_TRAINER_PHOTOS[found.slug])).toBe(Boolean(member.photo));
    }
  });

  it('holds every horse of every trainer, in the trainer order', () => {
    for (const member of getTeam()) {
      const trainer = SNAPSHOT.trainers.find(
        (one) => one.fullName === memberWords[member.key]?.name,
      );
      const names = trainer?.horseIds.map(
        (id) => SNAPSHOT.horses.find((horse) => horse.id === id)?.name,
      );
      expect(names).toEqual(TEAM_HORSES[member.key].map((listed) => splitName(listed).name));
    }
  });

  it('holds every win the app shows today, newest first, with its words in both languages', () => {
    const wins = getAllWins();
    expect(SNAPSHOT.wins).toHaveLength(wins.length);
    wins.forEach((win, index) => {
      const found = SNAPSHOT.wins[index];
      const horse = SNAPSHOT.horses.find((one) => one.id === found?.horseId);
      expect(found).toMatchObject({
        raceDate: win.isoDate,
        country: win.country,
        grade: win.grade,
        raceNameEn: winWords[win.key]?.race,
        raceNameAr: winWordsAr[win.key]?.race,
        reportEn: winWords[win.key]?.detail,
        odds: (winWords[win.key] as { facts: { odds?: string } }).facts.odds,
      });
      expect(horse?.name).toBe(win.horse);
      expect(found?.trainerIds).toHaveLength(win.trainers.length);
      expect(Boolean(found && SEED_WIN_PHOTOS[found.slug]?.newsPhoto)).toBe(Boolean(win.newsPhoto));
    });
  });

  it('has an address for every older key of a trainer or a win', () => {
    for (const member of getTeam()) {
      expect(SNAPSHOT.trainers.some((one) => one.slug === LEGACY_TRAINER_SLUGS[member.key])).toBe(
        true,
      );
    }
    for (const win of getAllWins()) {
      expect(SNAPSHOT.wins.some((one) => one.slug === LEGACY_WIN_SLUGS[win.key])).toBe(true);
    }
  });

  it('holds the stable numbers the app shows today', () => {
    expect(SNAPSHOT.stableFacts).toMatchObject({
      horsesTotal: STABLE_STATS.horses,
      winsTotal: STABLE_STATS.wins,
      uae: { prizeAed: OWNER_RESULTS.uae.prizeMoneyAed },
      europe: OWNER_RESULTS.europe,
    });
  });

  it('has a different address for every trainer, horse and win', () => {
    for (const list of [SNAPSHOT.trainers, SNAPSHOT.horses, SNAPSHOT.wins]) {
      expect(new Set(list.map((item) => item.slug)).size).toBe(list.length);
      expect(new Set(list.map((item) => item.id)).size).toBe(list.length);
    }
  });
});
