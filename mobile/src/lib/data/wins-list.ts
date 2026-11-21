import type { ImageContentPosition, ImageSource } from 'expo-image';

import type { TeamKey } from '@/lib/data/team';

/**
 * Every win confirmed in public race records, oldest first, as on the website
 * (client/src/lib/achievements.ts); later from our server. The words for each win are in
 * src/messages under `wins.<key>`.
 */
export type WinKey =
  | 'yechanceCatterick'
  | 'rakaan'
  | 'antrimNewcastle'
  | 'alLaith'
  | 'alLaithAlAin'
  | 'yechanceDubai'
  | 'antrim'
  | 'vercors'
  | 'thunder'
  | 'yechanceYork'
  | 'buraak'
  | 'yechanceNewbury'
  | 'laithStrasbourg'
  | 'yechance'
  | 'spareo'
  | 'karama'
  | 'majd';

export type Grade = 'G1' | 'G2' | 'G3';
export type WinCountry = 'uae' | 'uk' | 'france' | 'morocco';

export type Win = {
  key: WinKey;
  /** Horse names are proper nouns, so they are not translated. */
  horse: string;
  /** "YYYY-MM-DD". */
  isoDate: string;
  country: WinCountry;
  /** Group race level, when the win was a Group race. */
  grade?: Grade;
  /** Trainers in the Team list; empty when the trainer is not on the team. */
  trainers: readonly TeamKey[];
  photo: ImageSource;
  /** A different photo for the race report, when the website uses one. */
  newsPhoto?: ImageSource;
  /** Where to centre the photo when it is cropped, so the horse stays in view. */
  focus?: ImageContentPosition;
};

// Image paths must be written out: `@/` does not work in `require`.
export const WINS: readonly Win[] = [
  {
    key: 'yechanceCatterick',
    horse: 'Miss Yechance',
    isoDate: '2025-07-16',
    country: 'uk',
    trainers: [],
    photo: require('../../assets/wins/yechanceCatterick.jpg'),
  },
  {
    key: 'rakaan',
    horse: 'Rakaan',
    isoDate: '2025-11-15',
    country: 'uae',
    trainers: ['olascoaga'],
    photo: require('../../assets/wins/rakaanJebelAli.jpg'),
  },
  {
    key: 'antrimNewcastle',
    horse: 'Antrim',
    isoDate: '2025-12-05',
    country: 'uk',
    trainers: ['burke'],
    photo: require('../../assets/wins/antrimMeydan.jpg'),
  },
  {
    key: 'alLaith',
    horse: 'Al Laith',
    isoDate: '2025-12-06',
    country: 'uae',
    trainers: ['mehairbi'],
    photo: require('../../assets/wins/alLaithAbuDhabi.jpg'),
    focus: { left: '45%' },
  },
  {
    key: 'alLaithAlAin',
    horse: 'Al Laith',
    isoDate: '2026-01-03',
    country: 'uae',
    trainers: ['mehairbi'],
    photo: require('../../assets/wins/alLaithAlAin.jpg'),
    focus: { left: '12%' },
  },
  {
    key: 'yechanceDubai',
    horse: 'Miss Yechance',
    isoDate: '2026-01-09',
    country: 'uae',
    trainers: ['cintra', 'olascoaga'],
    photo: require('../../assets/wins/yechanceDpWorld.jpg'),
  },
  {
    key: 'antrim',
    horse: 'Antrim',
    isoDate: '2026-01-16',
    country: 'uae',
    trainers: ['burke'],
    photo: require('../../assets/wins/antrimMeydan.jpg'),
  },
  {
    key: 'vercors',
    horse: 'Vercors',
    isoDate: '2026-03-06',
    country: 'uae',
    trainers: ['cintra', 'olascoaga'],
    photo: require('../../assets/wins/vercorsMeydan.jpg'),
  },
  {
    key: 'thunder',
    horse: 'Al Leith Thunder',
    isoDate: '2026-03-15',
    country: 'uae',
    trainers: [],
    photo: require('../../assets/wins/thunderJebelAli.jpg'),
    focus: { left: '40%' },
  },
  {
    key: 'yechanceYork',
    horse: 'Miss Yechance',
    isoDate: '2026-08-19',
    country: 'uk',
    trainers: ['burke'],
    photo: require('../../assets/wins/yechanceYork.jpg'),
  },
  {
    key: 'buraak',
    horse: 'Buraak',
    isoDate: '2026-09-19',
    country: 'morocco',
    grade: 'G3',
    trainers: [],
    photo: require('../../assets/wins/buraakAnfa.jpg'),
    focus: { left: '60%' },
  },
  {
    key: 'yechanceNewbury',
    horse: 'Miss Yechance',
    isoDate: '2026-09-19',
    country: 'uk',
    grade: 'G3',
    trainers: ['burke'],
    photo: require('../../assets/wins/yechanceReturn.jpg'),
  },
  {
    key: 'laithStrasbourg',
    horse: 'Laith',
    isoDate: '2026-09-20',
    country: 'france',
    trainers: ['reynier'],
    photo: require('../../assets/wins/laithStrasbourg.jpg'),
    focus: { left: '40%' },
  },
  {
    key: 'yechance',
    horse: 'Miss Yechance',
    isoDate: '2026-10-04',
    country: 'france',
    grade: 'G1',
    trainers: ['burke'],
    photo: require('../../assets/wins/abbayePresentation.jpg'),
    focus: { left: '100%' },
  },
  {
    key: 'spareo',
    horse: 'Spareo',
    isoDate: '2026-11-01',
    country: 'france',
    grade: 'G3',
    trainers: ['demeaulte'],
    photo: require('../../assets/wins/spareoToulouse.jpg'),
    newsPhoto: require('../../assets/wins/spareoPresentation.jpg'),
    focus: { left: '25%' },
  },
  {
    key: 'karama',
    horse: 'Karama Al Leith',
    isoDate: '2026-11-05',
    country: 'france',
    trainers: ['reynier'],
    photo: require('../../assets/wins/karamaMarseille.jpg'),
    newsPhoto: require('../../assets/wins/karamaParade.jpg'),
  },
  {
    key: 'majd',
    horse: 'Majd Al Leith',
    isoDate: '2026-11-20',
    country: 'uae',
    trainers: ['cintra', 'olascoaga'],
    photo: require('../../assets/wins/majdMeydan.jpg'),
    newsPhoto: require('../../assets/wins/majdFinish.jpg'),
    focus: { left: '90%' },
  },
];
