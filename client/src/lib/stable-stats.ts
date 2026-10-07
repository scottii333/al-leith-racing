import { ACHIEVEMENTS } from "./achievements";
import { RACING_COUNTRIES, type RacingCountry } from "./countries";
import {
  HORSES_EUROPE,
  HORSES_MOROCCO,
  HORSES_UAE,
  type TrainerHorses,
} from "./horses";

/**
 * The stable's numbers, counted from the saved lists rather than typed in, so
 * the homepage and the About page always agree and update when a list changes.
 */
export const STABLES: readonly TrainerHorses[] = [
  ...HORSES_UAE,
  ...HORSES_EUROPE,
  ...HORSES_MOROCCO,
];

const horsesIn = (stables: readonly TrainerHorses[]) =>
  stables.reduce((sum, stable) => sum + stable.horses.length, 0);

export const STABLE_STATS = {
  countries: RACING_COUNTRIES.length,
  horses: horsesIn(STABLES),
  stables: STABLES.length,
  wins: ACHIEVEMENTS.length,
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
