import raceDaysData from './race-days.json';

/**
 * The upcoming UAE race days, the same list as the website's calendar
 * (client/src/lib/race-calendar.ts), as given by the stable from the racing calendar.
 * Later the system admin adds them on our server, and both the app and the website read them.
 */

export type VenueKey = 'meydan' | 'jebelali' | 'abudhabi' | 'alain' | 'sharjah';
type Breed = 'thoroughbred' | 'arabian';
type RaceClass = 'G1' | 'G2' | 'G3' | 'listed' | 'maiden' | 'conditions' | 'handicap';
/** "For 4YO+" (plus) or "For 4YO" (that age only), or Northern and Southern Hemisphere ages. */
type Ages = { age: number; plus: boolean } | { nh: number; sh: number };

type Race = {
  /** The race's own name in its official spelling; unnamed races use their number. */
  name?: string;
  number?: number;
  breed: Breed;
  class: RaceClass;
  /** A handicap's rating band, for example "85-105". */
  band?: string;
  ages: Ages;
  metres: number;
  surface: 'turf' | 'dirt';
  /** Prize money in UAE dirhams. */
  prize: number;
};

export type RaceDay = {
  /** "YYYY-MM-DD", the day of the meeting. */
  date: string;
  venue: VenueKey;
  races: readonly Race[];
};

// The list itself is plain data in race-days.json, so it can be swapped for our server's list later.
const RACE_DAYS = raceDaysData as readonly RaceDay[];

/** The race days from `today` ("YYYY-MM-DD") on, soonest first. Days that have passed are left out. */
export function getUpcomingRaceDays(
  today: string,
  days: readonly RaceDay[] = RACE_DAYS,
): RaceDay[] {
  return days.filter((day) => day.date >= today).sort((a, b) => a.date.localeCompare(b.date));
}

/** The UAE is 4 hours ahead of UTC all year: it has no summer time. */
const UAE_OFFSET_MS = 4 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Today as "YYYY-MM-DD" on the UAE calendar, the same day our server uses
 * (backend/src/common/uae-date.ts), so the app and the server agree on what has passed.
 */
export function todayIso(now: Date = new Date()): string {
  return new Date(now.getTime() + UAE_OFFSET_MS).toISOString().slice(0, 10);
}

// The same number of days our server keeps (backend/src/content/wins/win-news.ts, spec R40).
const NEWS_DAYS = 14;

/** Our server's rule for a race that is still news: run today or in the 14 days before. */
export function isNewsRace(raceDate: string, now: Date = new Date()): boolean {
  return raceDate >= todayIso(new Date(now.getTime() - NEWS_DAYS * DAY_MS));
}

/** How long until the next UAE day starts, so a screen can move on to it. */
export function msUntilNextDay(now: Date = new Date()): number {
  const uae = now.getTime() + UAE_OFFSET_MS;
  return DAY_MS - (uae % DAY_MS);
}
