import { sampleId, samplePhoto } from './sample-book';

/**
 * What the app should read of the public pages in the samples (backend/test/samples/sample-content.ts),
 * for the public answer and for the admin's lists of the same rows.
 */
export const fullTrainer = {
  id: sampleId(101),
  fullName: 'Paula Public',
  fullNameAr: 'باولا العامة',
  country: 'uae',
  knownFor: 'Public Star',
  bioEn: 'Trains Public Star.',
  bioAr: 'تدرب ببليك ستار.',
  photoUrl: samplePhoto('content/trainers', 101, 821),
  photoAltEn: 'Paula Public beside a horse',
  photoAltAr: 'باولا بجانب حصان',
  horseIds: [sampleId(111)],
};
export const bareTrainer = {
  id: sampleId(102),
  fullName: 'Peter Plain',
  fullNameAr: 'بيتر',
  country: 'uk',
  horseIds: [],
};

export const fullHorse = { id: sampleId(111), name: 'Public Star', bredIn: 'IRE' };
export const bareHorse = { id: sampleId(112), name: 'Plain Moon' };
export const spareHorse = { id: sampleId(113), name: 'Spare Sun' };

export const fullWin = {
  id: sampleId(121),
  slug: 'public-star-2026-02-14',
  raceDate: '2026-02-14',
  country: 'uae',
  grade: 'G2',
  surface: 'turf',
  goingEn: 'Good',
  goingAr: 'جيدة',
  winningTime: '1:36.20',
  odds: '5/1',
  horseId: fullHorse.id,
  trainerIds: [fullTrainer.id],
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
  photoUrl: samplePhoto('content/wins', 121, 831),
  photoAltEn: 'Public Star at the post',
  photoAltAr: 'الفرس عند خط النهاية',
  photoFocusX: 40,
  newsPhotoUrl: samplePhoto('content/wins-news', 121, 832),
  newsPhotoAltEn: 'The team with the cup',
  newsPhotoAltAr: 'الفريق مع الكأس',
};
export const bareWin = {
  id: sampleId(122),
  slug: 'plain-moon-2025-07-01',
  raceDate: '2025-07-01',
  country: 'morocco',
  horseId: bareHorse.id,
  trainerIds: [],
  otherTrainerEn: 'Oscar Other',
  otherTrainerAr: 'أوسكار',
  raceNameEn: 'The Plain Race',
  raceNameAr: 'السباق',
  racecourseEn: 'Casablanca',
  racecourseAr: 'الدار البيضاء',
  categoryEn: 'Handicap',
  categoryAr: 'هانديكاب',
};

export const stableFacts = {
  horsesTotal: 101,
  stables: 11,
  countries: 3,
  winsTotal: 202,
  uae: { wins: 21, runs: 122, placings: 43, prizeAed: 5_000_000 },
  europe: { franceWins: 14, ukWins: 25, placings: 36 },
  asOf: '2026-05-31',
};
