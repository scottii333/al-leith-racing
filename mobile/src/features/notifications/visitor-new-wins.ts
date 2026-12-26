import { isNewsRace } from '@/lib/data/race-days';

/** How many of the newest wins the visitors' bell page shows. */
export const VISITOR_WINS = 5;
// On a fresh install nothing is saved, so the newest few wins start as new.
const NEW_AT_START = 3;

/** The wins a visitor sees on the bell page, newest first (the content already sends them so). */
export function shownWins<Win>(wins: readonly Win[]): Win[] {
  return wins.slice(0, VISITOR_WINS);
}

/**
 * Which of the shown wins are new for this phone. The page and the bell's number both use this,
 * so the number always equals the rows under New.
 */
export function newWinSlugs(
  shown: readonly { slug: string; raceDate: string }[],
  seen: readonly string[] | undefined,
  now: Date = new Date(),
): string[] {
  if (seen === undefined) return shown.slice(0, NEW_AT_START).map((win) => win.slug);
  const known = new Set(seen);
  // A past win typed in later is not news here either, as on our server (spec R40).
  return shown
    .filter((win) => !known.has(win.slug) && isNewsRace(win.raceDate, now))
    .map((win) => win.slug);
}

// Everything ever seen is kept, so the app's older built-in copy or a removed win cannot make an old one new again.
export function seenAfter(
  wins: readonly { slug: string }[],
  seen: readonly string[] | undefined,
): string[] {
  return [...new Set([...(seen ?? []), ...wins.map((win) => win.slug)])];
}
