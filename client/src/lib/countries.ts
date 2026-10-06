/** The three countries Al Leith Racing's horses are trained and race in. */
export const RACING_COUNTRIES = ["uae", "uk", "france"] as const;

export type RacingCountry = (typeof RACING_COUNTRIES)[number];
