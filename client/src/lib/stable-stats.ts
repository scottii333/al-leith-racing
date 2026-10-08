import { ACHIEVEMENTS } from "./achievements";
import { RACING_COUNTRIES, type RacingCountry } from "./countries";
import { HORSES_EUROPE, HORSES_UAE, type TrainerHorses } from "./horses";

/**
 * Results figures given by the owner (October 2026), shown in the summary at
 * the top of the Achievements page. They are the owner's own count and are not
 * yet matched to the win cards below, which list only the wins confirmed in
 * public race records.
 */
export const OWNER_RESULTS = {
  uae: { wins: 11, runs: 53, placings: 11, prizeMoneyAed: 1_554_510 },
  europe: { franceWins: 8, ukWins: 4, placings: 28 },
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

export const STABLE_STATS = {
  countries: RACING_COUNTRIES.length,
  horses: horsesIn(STABLES),
  stables: STABLES.length,
  /** The owner's total: wins in the UAE, France and the UK. */
  wins:
    OWNER_RESULTS.uae.wins +
    OWNER_RESULTS.europe.franceWins +
    OWNER_RESULTS.europe.ukWins,
  /** Wins with their own card, date and photo (the Achievements list, calendar and news). */
  recordedWins: ACHIEVEMENTS.length,
  groupOneWins: ACHIEVEMENTS.filter((win) => win.grade === "G1").length,
};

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
