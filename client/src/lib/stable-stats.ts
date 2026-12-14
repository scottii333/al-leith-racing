import { ACHIEVEMENTS } from "./achievements";
import { STABLE_COUNTRIES, type RacingCountry } from "./countries";
import { HORSES_EUROPE, HORSES_UAE, type TrainerHorses } from "./horses";

/**
 * Results figures given by the owner (October 2026, plus the wins of Majd Al
 * Leith, Mossoul, Ezz Al Leith and Al Leith Warrior from 20 to 28 November
 * 2026, Al Leith Shadow on 4 December 2026 and Al Laith on 12 December
 * 2026), shown in the summary at
 * the top of the Achievements page. They are the owner's own count and are not
 * yet matched to the win cards below, which list only the wins confirmed in
 * public race records.
 */
export const OWNER_RESULTS = {
  uae: { wins: 16, runs: 53, placings: 11, prizeMoneyAed: 1_554_510 },
  europe: { franceWins: 8, ukWins: 5, placings: 28 },
} as const;

/**
 * The stable's numbers, counted from the saved lists rather than typed in, so
 * the homepage and the About page always agree and update when a list changes.
 */
export const STABLES: readonly TrainerHorses[] = [
  ...HORSES_UAE,
  ...HORSES_EUROPE,
];

const horsesIn = (stables: readonly TrainerHorses[]) =>
  stables.reduce((sum, stable) => sum + stable.horses.length, 0);

/**
 * Leith Stable, the home stable in Libya, from the owner (October 2026): one stable with
 * over 50 horses. There is no trainer or horse list for it yet, so it is
 * counted here rather than listed in horses.ts, and its horses are shown as
 * "50+" (and the stable's total as "103+").
 */
export const LIBYA_STABLE = { stables: 1, horses: 50 } as const;

export const STABLE_STATS = {
  /** Libya, the UAE, the UK and France. */
  countries: STABLE_COUNTRIES.length,
  /** At least this many: the listed horses plus Libya's "over 50", so always shown with a "+". */
  horses: horsesIn(STABLES) + LIBYA_STABLE.horses,
  stables: STABLES.length + LIBYA_STABLE.stables,
  /** The owner's total: wins in the UAE, France and the UK. */
  wins:
    OWNER_RESULTS.uae.wins +
    OWNER_RESULTS.europe.franceWins +
    OWNER_RESULTS.europe.ukWins,
  /** Wins with their own card, date and photo (the Achievements list, calendar and news). */
  recordedWins: ACHIEVEMENTS.length,
  groupOneWins: ACHIEVEMENTS.filter((win) => win.grade === "G1").length,
};

/** The horse total in words for sentences, e.g. "103+". */
export const HORSES_TEXT = `${STABLE_STATS.horses}+`;

/** One country's stables, horse count and wins (wins newest first). */
export function countryStats(country: RacingCountry) {
  const stables = STABLES.filter((stable) => stable.country === country);
  return {
    country,
    stables,
    horses: horsesIn(stables),
    wins: ACHIEVEMENTS.filter((win) => win.country === country).toReversed(),
  };
}
