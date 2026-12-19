/**
 * The public content as our server answers `GET /content` (backend/docs/content-api.md). An empty
 * optional is `undefined` here (the answer's `null`), and a photo link is only kept when it is secure.
 */
export const CONTENT_COUNTRIES = ['uae', 'france', 'uk'] as const;
export type ContentCountry = (typeof CONTENT_COUNTRIES)[number];

export const WIN_COUNTRIES = ['uae', 'uk', 'france', 'morocco'] as const;
export type WinCountry = (typeof WIN_COUNTRIES)[number];

export const GRADES = ['G1', 'G2', 'G3'] as const;
export type Grade = (typeof GRADES)[number];

export const SURFACES = ['turf', 'dirt', 'all_weather'] as const;
export type Surface = (typeof SURFACES)[number];

export const BRED_IN = ['AE', 'FR', 'GB', 'IRE', 'USA', 'CHI'] as const;
export type BredIn = (typeof BRED_IN)[number];

export type ContentTrainer = {
  id: string;
  /** The address of the trainer's page, made by our server and never changed. */
  slug: string;
  fullName: string;
  fullNameAr: string;
  country: ContentCountry;
  /** A horse's name, shown under the trainer's name. */
  knownFor?: string;
  bioEn?: string;
  bioAr?: string;
  /** A 1-hour link. Keep a picture under `photoCacheKey(link)`, never under the link itself. */
  photoUrl?: string;
  photoAltEn?: string;
  photoAltAr?: string;
  /** 1 and up inside the country. */
  position: number;
  /** The trainer's horses, in order. */
  horseIds: string[];
};

export type ContentHorse = { id: string; slug: string; name: string; bredIn?: BredIn };

export type ContentWin = {
  id: string;
  slug: string;
  /** `YYYY-MM-DD`, the UAE day. */
  raceDate: string;
  country: WinCountry;
  grade?: Grade;
  surface?: Surface;
  goingEn?: string;
  goingAr?: string;
  /** As racing writes it, such as `1:12.90`. */
  winningTime?: string;
  /** The betting odds as the race record gives them, such as `12/1` or `11/10 favourite`. */
  odds?: string;
  horseId: string;
  /** The Team trainers, in the Team page's order. Empty when `otherTrainerEn` names the trainer. */
  trainerIds: string[];
  otherTrainerEn?: string;
  otherTrainerAr?: string;
  raceNameEn: string;
  raceNameAr: string;
  racecourseEn: string;
  racecourseAr: string;
  categoryEn: string;
  categoryAr: string;
  distanceEn?: string;
  distanceAr?: string;
  jockeyEn?: string;
  jockeyAr?: string;
  marginEn?: string;
  marginAr?: string;
  /** How many horses ran. */
  fieldSize?: number;
  /** The winner's share, in dirhams. */
  prizeAed?: number;
  /** The race report. A few early wins have none, so a page shows no paragraph for them. */
  reportEn?: string;
  reportAr?: string;
  photoUrl?: string;
  photoAltEn?: string;
  photoAltAr?: string;
  /** Where to centre the photo when it is cropped, 0 (left) to 100 (right). */
  photoFocusX?: number;
  /** The second photo, for the race report and the sign-in screen. */
  newsPhotoUrl?: string;
  newsPhotoAltEn?: string;
  newsPhotoAltAr?: string;
};

export type StableFacts = {
  horsesTotal: number;
  stables: number;
  countries: number;
  winsTotal: number;
  uae: { wins: number; runs: number; placings: number; prizeAed: number };
  europe: { franceWins: number; ukWins: number; placings: number };
  /** `YYYY-MM-DD`. */
  asOf: string;
};

export type Content = {
  /** When our server built the answer, or the snapshot was made. */
  asOf: string;
  trainers: ContentTrainer[];
  horses: ContentHorse[];
  wins: ContentWin[];
  stableFacts: StableFacts;
};
