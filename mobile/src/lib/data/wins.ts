import type { ImageSource } from 'expo-image';

/**
 * The wins shown on Home, copied from the website's list of wins (with the same dates and
 * photos). The words for each win are in src/messages under `wins.<key>`. Later this list
 * comes from our own server, so screens ask for it through the functions below.
 */
export type WinKey =
  'thunder' | 'buraak' | 'yechanceNewbury' | 'laithStrasbourg' | 'yechance' | 'spareo';

type Grade = 'G1' | 'G2' | 'G3';

export type Win = {
  key: WinKey;
  /** Horse names are proper nouns, so they are not translated. */
  horse: string;
  /** "YYYY-MM-DD". */
  isoDate: string;
  /** Group race level, when the win was a Group race. */
  grade?: Grade;
  photo: ImageSource;
  /** A different photo for the news report, when the website uses one. */
  newsPhoto?: ImageSource;
};

// Oldest first, like the website's list. Image paths must be written out: `@/` does not work in `require`.
const WINS: readonly Win[] = [
  {
    key: 'thunder',
    horse: 'Al Leith Thunder',
    isoDate: '2026-03-15',
    photo: require('../../assets/wins/thunderJebelAli.jpg'),
  },
  {
    key: 'buraak',
    horse: 'Buraak',
    isoDate: '2026-09-19',
    grade: 'G3',
    photo: require('../../assets/wins/buraakAnfa.jpg'),
  },
  {
    key: 'yechanceNewbury',
    horse: 'Miss Yechance',
    isoDate: '2026-09-19',
    grade: 'G3',
    photo: require('../../assets/wins/yechanceReturn.jpg'),
  },
  {
    key: 'laithStrasbourg',
    horse: 'Laith',
    isoDate: '2026-09-20',
    photo: require('../../assets/wins/laithStrasbourg.jpg'),
  },
  {
    key: 'yechance',
    horse: 'Miss Yechance',
    isoDate: '2026-10-04',
    grade: 'G1',
    photo: require('../../assets/wins/abbayePresentation.jpg'),
  },
  {
    key: 'spareo',
    horse: 'Spareo',
    isoDate: '2026-11-01',
    grade: 'G3',
    photo: require('../../assets/wins/spareoToulouse.jpg'),
    newsPhoto: require('../../assets/wins/spareoPresentation.jpg'),
  },
];

/** The newest wins first. When two share a date, the one added later comes first. */
export function newestFirst(wins: readonly Win[]): Win[] {
  return wins
    .map((win, order) => ({ win, order }))
    .sort((a, b) => b.win.isoDate.localeCompare(a.win.isoDate) || b.order - a.order)
    .map(({ win }) => win);
}

const GRADE_RANK: Record<Grade, number> = { G1: 3, G2: 2, G3: 1 };

/** A higher number means a bigger race. A win in no Group race is 0. */
export function gradeRank(win: Win): number {
  return win.grade ? GRADE_RANK[win.grade] : 0;
}

/** Every win the app holds, newest first, for search. */
export function getAllWins(): Win[] {
  return newestFirst(WINS);
}

/** The latest wins, for the News section. */
export function getLatestWins(count: number): Win[] {
  return newestFirst(WINS).slice(0, count);
}

/**
 * The biggest wins (Group 1 first, then Group 3 and so on, newest first within a level), for the
 * Achievements section. Wins named in `exclude` are left out, so a win is not shown twice on Home.
 */
export function getHighlightWins(count: number, exclude: readonly WinKey[] = []): Win[] {
  return newestFirst(WINS)
    .filter((win) => !exclude.includes(win.key))
    .sort((a, b) => gradeRank(b) - gradeRank(a))
    .slice(0, count);
}
