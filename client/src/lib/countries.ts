/** The three countries Al Leith Racing's horses are trained in (the stable's own countries). */
export const RACING_COUNTRIES = ["uae", "uk", "france"] as const;

export type RacingCountry = (typeof RACING_COUNTRIES)[number];

/** Every country the stable has won in — its own three, plus Morocco (Buraak's UAE President Cup). */
export const WIN_COUNTRIES = [...RACING_COUNTRIES, "morocco"] as const;

export type WinCountry = (typeof WIN_COUNTRIES)[number];
