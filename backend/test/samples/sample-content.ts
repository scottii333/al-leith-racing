import type { Database } from '../../src/database/database.js';
import {
  contentHorses,
  stableFacts,
  trainerHorses,
  trainers,
  wins,
  winTrainers,
} from '../../src/database/schema/index.js';
import { photoKey } from './sample-stable.js';
import { testId } from './steady.js';

// The public pages: "full" has every box filled, "bare" only what is required.
export const CONTENT = {
  fullTrainer: testId(101),
  bareTrainer: testId(102),
  fullHorse: testId(111),
  bareHorse: testId(112),
  // In no win and no trainer's list, so it can be hidden.
  spareHorse: testId(113),
  fullWin: testId(121),
  bareWin: testId(122),
} as const;

export async function seedSampleContent(db: Database) {
  await db.insert(trainers).values([
    {
      id: CONTENT.fullTrainer,
      slug: 'paula-public',
      fullName: 'Paula Public',
      fullNameAr: 'باولا العامة',
      country: 'uae',
      position: 1,
      knownFor: 'Public Star',
      bioEn: 'Trains Public Star.',
      bioAr: 'تدرب ببليك ستار.',
      photoKey: photoKey('content/trainers', CONTENT.fullTrainer, 821),
      photoAltEn: 'Paula Public beside a horse',
      photoAltAr: 'باولا بجانب حصان',
    },
    {
      id: CONTENT.bareTrainer,
      slug: 'peter-plain',
      fullName: 'Peter Plain',
      fullNameAr: 'بيتر',
      country: 'uk',
      position: 1,
    },
  ]);
  await db.insert(contentHorses).values([
    {
      id: CONTENT.fullHorse,
      slug: 'public-star',
      name: 'Public Star',
      bredIn: 'IRE',
    },
    { id: CONTENT.bareHorse, slug: 'plain-moon', name: 'Plain Moon' },
    { id: CONTENT.spareHorse, slug: 'spare-sun', name: 'Spare Sun' },
  ]);
  await db.insert(trainerHorses).values({
    trainerId: CONTENT.fullTrainer,
    horseId: CONTENT.fullHorse,
    position: 1,
  });
  await db.insert(wins).values([
    {
      id: CONTENT.fullWin,
      slug: 'public-star-2026-02-14',
      horseId: CONTENT.fullHorse,
      raceDate: '2026-02-14',
      country: 'uae',
      grade: 'G2',
      surface: 'turf',
      goingEn: 'Good',
      goingAr: 'جيدة',
      winningTime: '1:36.20',
      odds: '5/1',
      raceNameEn: 'The Sample Cup',
      raceNameAr: 'كأس العينة',
      racecourseEn: 'Meydan',
      racecourseAr: 'ميدان',
      categoryEn: 'Group 2',
      categoryAr: 'الفئة الثانية',
      distanceEn: '1,600m',
      distanceAr: '1600 متر',
      jockeyEn: 'Jo Jockey',
      jockeyAr: 'جو',
      marginEn: '2 lengths',
      marginAr: 'طولان',
      fieldSize: 12,
      prizeAed: 500_000,
      reportEn: 'She led all the way.',
      reportAr: 'تصدرت السباق.',
      photoKey: photoKey('content/wins', CONTENT.fullWin, 831),
      photoAltEn: 'Public Star at the post',
      photoAltAr: 'الفرس عند خط النهاية',
      photoFocusX: 40,
      newsPhotoKey: photoKey('content/wins-news', CONTENT.fullWin, 832),
      newsPhotoAltEn: 'The team with the cup',
      newsPhotoAltAr: 'الفريق مع الكأس',
    },
    {
      id: CONTENT.bareWin,
      slug: 'plain-moon-2025-07-01',
      horseId: CONTENT.bareHorse,
      raceDate: '2025-07-01',
      country: 'morocco',
      raceNameEn: 'The Plain Race',
      raceNameAr: 'السباق',
      racecourseEn: 'Casablanca',
      racecourseAr: 'الدار البيضاء',
      categoryEn: 'Handicap',
      categoryAr: 'هانديكاب',
      otherTrainerEn: 'Oscar Other',
      otherTrainerAr: 'أوسكار',
    },
  ]);
  await db
    .insert(winTrainers)
    .values({ winId: CONTENT.fullWin, trainerId: CONTENT.fullTrainer });
  await db.insert(stableFacts).values({
    horsesTotal: 101,
    stables: 11,
    countries: 3,
    winsTotal: 202,
    uaeWins: 21,
    uaeRuns: 122,
    uaePlacings: 43,
    uaePrizeAed: 5_000_000,
    franceWins: 14,
    ukWins: 25,
    europePlacings: 36,
    asOf: '2026-05-31',
  });
}
