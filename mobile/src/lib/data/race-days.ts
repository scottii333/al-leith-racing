import type { ImageSource } from 'expo-image';

import raceDaysData from './race-days.json';

/**
 * The upcoming UAE race days, the same list as the website's calendar
 * (client/src/lib/race-calendar.ts), as given by the stable from the racing calendar.
 * Later the system admin adds them on our server, and both the app and the website read them.
 */

export type VenueKey = 'meydan' | 'jebelali' | 'abudhabi' | 'alain' | 'sharjah';
export type Breed = 'thoroughbred' | 'arabian';
export type RaceClass = 'G1' | 'G2' | 'G3' | 'listed' | 'maiden' | 'conditions' | 'handicap';
/** "For 4YO+" (plus) or "For 4YO" (that age only), or Northern and Southern Hemisphere ages. */
export type Ages = { age: number; plus: boolean } | { nh: number; sh: number };

export type Race = {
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

/** A photo from each racecourse, the same ones the website uses. Sharjah has none yet. */
export const VENUE_PHOTOS: Partial<Record<VenueKey, ImageSource>> = {
  meydan: require('../../assets/wins/vercorsMeydan.jpg'),
  abudhabi: require('../../assets/wins/alLaithAbuDhabi.jpg'),
  alain: require('../../assets/wins/alLaithAlAin.jpg'),
  jebelali: require('../../assets/wins/rakaanJebelAli.jpg'),
};

/** Strongest first: a day's headline class is the best of its races. */
const CLASS_ORDER: readonly RaceClass[] = ['G1', 'G2', 'G3', 'listed'];

/** The race days from `today` ("YYYY-MM-DD") on, soonest first. Days that have passed are left out. */
export function getUpcomingRaceDays(
  today: string,
  days: readonly RaceDay[] = RACE_DAYS,
): RaceDay[] {
  return days.filter((day) => day.date >= today).sort((a, b) => a.date.localeCompare(b.date));
}

/** The best Group or Listed class run that day, or nothing when the day has none. */
export function headlineClass(day: RaceDay): RaceClass | undefined {
  return CLASS_ORDER.find((level) => day.races.some((race) => race.class === level));
}

/** A Group or Listed race, shown in bold. */
export function isFeatureRace(race: Race): boolean {
  return CLASS_ORDER.includes(race.class);
}

/** Today as "YYYY-MM-DD" in the phone's own time. */
export function todayIso(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}
