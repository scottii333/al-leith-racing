import type { StaticImageData } from "next/image";

import type { WinCountry } from "./countries";

/**
 * Every Al Leith Racing win confirmed in public race records, oldest first.
 * This file holds the facts; the words for each win (race, venue, note, photo
 * description) live in `messages/*.json` under `achievements.items.<key>`.
 *
 * `bigAchievement: true` puts a win in the homepage "Featured Wins". The full
 * list is for the Achievements page.
 */
export type AchievementCountry = WinCountry;

/** Which of the owner's photos the win shows (files in `public/images/wins/`). */
export type AchievementPhoto =
  | "abbayePresentation"
  | "yechanceReturn"
  | "thunderJebelAli"
  | "vercorsMeydan"
  | "alLaithAbuDhabi"
  | "yechanceYork"
  | "antrimMeydan"
  | "yechanceDpWorld"
  | "alLaithAlAin"
  | "antrimNewcastle"
  | "yechanceCatterick"
  | "rakaanJebelAli"
  | "buraakAnfa"
  | "laithStrasbourg"
  | "spareoToulouse"
  | "spareoPresentation"
  | "karamaMarseille"
  | "karamaParade"
  | "majdMeydan"
  | "majdTimingBoard";

export type AchievementRecord = {
  key: string;
  /** Horse names are proper nouns, so they are not translated. */
  horse: string;
  /** "YYYY-MM-DD", or "YYYY-MM" when only the month is known. */
  isoDate: string;
  country: AchievementCountry;
  /** Group race level, when the win was a Group race. */
  grade?: "G1" | "G2" | "G3";
  /** Keys of `team.members`; empty when the trainer isn't in the Team section. */
  trainers: readonly string[];
  bigAchievement: boolean;
  photo: AchievementPhoto;
  /** A different photo for the News (the homepage story and the News page); the win card, Achievements and Calendar keep `photo`. */
  newsPhoto?: AchievementPhoto;
  /** Where the facts were checked. */
  sources: readonly string[];
};

export const ACHIEVEMENTS: readonly AchievementRecord[] = [
  {
    key: "yechanceCatterick",
    horse: "Miss Yechance",
    isoDate: "2025-07-16",
    country: "uk",
    trainers: [],
    bigAchievement: false,
    photo: "yechanceCatterick",
    sources: [
      "https://www.racingpost.com/results/10/catterick/2025-07-16/898105",
      "https://www.sportinglife.com/racing/results/2025-07-16/catterick/868324/ebf-restricted-novice-stakes-gbb-race",
    ],
  },
  {
    key: "rakaan",
    horse: "Rakaan",
    isoDate: "2025-11-15",
    country: "uae",
    trainers: ["olascoaga"],
    bigAchievement: false,
    photo: "rakaanJebelAli",
    sources: [
      "https://www.racingpost.com/results/565/jebel-ali/2025-11-15/908288/",
      "https://emiratesracing.com/racecard/2025-11-15/3/results",
    ],
  },
  {
    key: "antrimNewcastle",
    horse: "Antrim",
    isoDate: "2025-12-05",
    country: "uk",
    trainers: ["burke"],
    bigAchievement: false,
    photo: "antrimNewcastle",
    sources: [
      "https://emiratesracing.com/horses/h-76332",
      "https://www.racingpost.com/results/2025-12-05",
    ],
  },
  {
    key: "alLaith",
    horse: "Al Laith",
    isoDate: "2025-12-06",
    country: "uae",
    trainers: ["mehairbi"],
    bigAchievement: true,
    photo: "alLaithAbuDhabi",
    sources: [
      "https://www.prnewswire.com/news-releases/under-the-patronage-of-his-highness-sheikh-mansour-bin-zayed-al-nahyan-his-excellency-sheikh-khalifa-bin-tahnoon-bin-mohammed-al-nahyan-attends-the-grand-finale-of-the-33rd-uae-president-cup-for-arabian-purebred-horses-at-abu-dha-302645619.html",
      "https://emiratesracing.com/horses/2084930",
    ],
  },
  {
    key: "alLaithAlAin",
    horse: "Al Laith",
    isoDate: "2026-01-03",
    country: "uae",
    trainers: ["mehairbi"],
    bigAchievement: false,
    photo: "alLaithAlAin",
    sources: ["https://emiratesracing.com/horses/2084930"],
  },
  {
    key: "yechanceDubai",
    horse: "Miss Yechance",
    isoDate: "2026-01-09",
    country: "uae",
    trainers: ["cintra", "olascoaga"],
    bigAchievement: false,
    photo: "yechanceDpWorld",
    sources: [
      "https://www.sportinglife.com/racing/results/2026-01-09/meydan/897916/race-8-dp-world-express-handicap-turf",
      "https://www.khaleejtimes.com/sports/horse-racing/global-trainers-show-their-strength-in-dubai-racing-carnivals-explosive-start-to-the-new-year",
    ],
  },
  {
    key: "antrim",
    horse: "Antrim",
    isoDate: "2026-01-16",
    country: "uae",
    trainers: ["burke"],
    bigAchievement: false,
    photo: "antrimMeydan",
    sources: [
      "https://www.sportinglife.com/racing/results/2026-01-16/meydan/899033/azizi-milan-handicap-dirt",
      "https://emiratesracing.com/horses/h-76332",
    ],
  },
  {
    key: "vercors",
    horse: "Vercors",
    isoDate: "2026-03-06",
    country: "uae",
    trainers: ["cintra", "olascoaga"],
    bigAchievement: true,
    photo: "vercorsMeydan",
    sources: [
      "https://www.skysports.com/racing/results/full-result/1355782/meydan/06-03-2026/race-8-emaar-velocity-handicap-turf",
      "https://emiratesracing.com/horses/h-73758",
    ],
  },
  {
    key: "thunder",
    horse: "Al Leith Thunder",
    isoDate: "2026-03-15",
    country: "uae",
    trainers: [],
    bigAchievement: true,
    photo: "thunderJebelAli",
    sources: [
      "https://myracing.com/results/915722/2026-03-15/jebel-ali/race-3-ess-maiden-cup-dirt/",
      "https://emiratesracing.com/horses/h-75914",
    ],
  },
  {
    key: "yechanceYork",
    horse: "Miss Yechance",
    isoDate: "2026-08-19",
    country: "uk",
    trainers: ["burke"],
    bigAchievement: false,
    photo: "yechanceYork",
    sources: [
      "https://www.racingpost.com/results/107/york/2026-08-19/924988",
      "https://www.racingpost.com/bloodstock/bloodstock-news/sales-news/the-platform-can-provide-fantastic-opportunities-group-1-result-for-tattersalls-online-graduate-miss-yechance-aqWCd0e0cVnN/",
    ],
  },
  {
    key: "buraak",
    horse: "Buraak",
    isoDate: "2026-09-19",
    country: "morocco",
    grade: "G3",
    trainers: [],
    bigAchievement: true,
    photo: "buraakAnfa",
    sources: [
      "https://fr.le360.ma/societe/uae-moroccan-festival-la-deuxieme-edition-sacheve-a-casa-anfa-avec-le-sacre-de-buraak_MJNOG2YEABBQRIUD3UGY25JYNA/",
      "https://sharjah24.ae/en/Articles/2026/09/18/17-horses-vie-for-UAE-Presidents-Cup-Title-in-Morocco",
      "https://en.yabiladi.com/articles/details/203220/moroccan-festival-puts-morocco-s-arabian-horse.html",
      "https://www.instagram.com/p/DdhoYU_iCTj/",
    ],
  },
  {
    key: "yechanceNewbury",
    horse: "Miss Yechance",
    isoDate: "2026-09-19",
    country: "uk",
    grade: "G3",
    trainers: ["burke"],
    bigAchievement: true,
    photo: "yechanceReturn",
    sources: [
      "https://www.racingpost.com/results/36/newbury/2026-09-19/926801/",
      "https://www.racingpost.com/news/reports/shes-done-nothing-but-improve-karl-burke-shines-with-another-sprinter-as-miss-yechance-backs-up-in-newbury-group-3-aUoxO6a0bViK/",
    ],
  },
  {
    key: "laithStrasbourg",
    horse: "Laith",
    isoDate: "2026-09-20",
    country: "france",
    trainers: ["reynier"],
    bigAchievement: true,
    photo: "laithStrasbourg",
    sources: [
      "https://www.equidia.fr/courses/2026-09-20/R3/C2",
      "https://www.geny.com/course/1685337/arrivee-rapports",
      "https://www.instagram.com/p/DdgUUs9DuFN/",
    ],
  },
  {
    key: "yechance",
    horse: "Miss Yechance",
    isoDate: "2026-10-04",
    country: "france",
    grade: "G1",
    trainers: ["burke"],
    bigAchievement: true,
    photo: "abbayePresentation",
    sources: [
      "https://www.france-galop.com/en/content/prix-de-labbaye-de-longchamp-longines-miss-yechance-winning-supplementary-entry",
      "https://www.bloodhorse.com/horse-racing/articles/294993/five-group-1s-bc-berths-featured-on-arc-undercard",
    ],
  },
  {
    key: "spareo",
    horse: "Spareo",
    isoDate: "2026-11-01",
    country: "france",
    grade: "G3",
    trainers: ["demeaulte"],
    bigAchievement: true,
    photo: "spareoToulouse",
    newsPhoto: "spareoPresentation",
    sources: [
      "https://www.geny.com/course/1695520-2026-11-01-toulouse-prix-mushrae/arrivee-rapports",
      "https://www.zeturf.fr/fr/course-du-jour/2026-11-01/R5C6-toulouse-prix-mushrae",
      "https://www.equidia.fr/courses/2026-11-01/R5/C6",
      "https://www.instagram.com/p/DfNdpjGjW-F/",
    ],
  },
  {
    key: "karama",
    horse: "Karama Al Leith",
    isoDate: "2026-11-05",
    country: "france",
    trainers: ["reynier"],
    bigAchievement: true,
    photo: "karamaMarseille",
    newsPhoto: "karamaParade",
    sources: [
      "https://www.geny.com/course/1696284-2026-11-05-marseille-vivaux-prix-du-clos-guiot/arrivee-rapports",
      "https://www.equidia.fr/courses/2026-11-05/R4/C8",
    ],
  },
  {
    key: "majd",
    horse: "Majd Al Leith",
    isoDate: "2026-11-20",
    country: "uae",
    trainers: ["cintra", "olascoaga"],
    bigAchievement: true,
    photo: "majdMeydan",
    newsPhoto: "majdTimingBoard",
    sources: [
      "https://drcwebblob.blob.core.windows.net/drcwebmediacontent/2026/11/2026-11-20_Racecard_E_Azizi_Interactive_compressed.pdf",
    ],
  },
];

/** One win, worded for a page: what the win cards and the roadmaps show. */
export type Achievement = {
  key: string;
  country: WinCountry;
  category: string;
  horse: string;
  race: string;
  venue: string;
  detail: string;
  date: string;
  isoDate: string;
  image: StaticImageData;
  imageAlt: string;
  /** Where to centre the photo when it is cropped ("45% 50%"); centred when left out. */
  imagePosition?: string;
  /** A few short facts from the result ("Distance: 1,000m"), shown beside the path on the Achievements page. */
  facts?: { key: string; label: string; value: string }[];
};
