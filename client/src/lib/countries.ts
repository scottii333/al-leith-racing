/** Libya: the stable's home country, where it has its own stable. Always listed first. */
export const HOME_COUNTRY = "libya" as const;

/** The three countries where the stable's horses are with named trainers (listed in horses.ts). */
export const RACING_COUNTRIES = ["uae", "uk", "france"] as const;

export type RacingCountry = (typeof RACING_COUNTRIES)[number];

/** Every country the stable has horses in, Libya first. */
export const STABLE_COUNTRIES = [HOME_COUNTRY, ...RACING_COUNTRIES] as const;

export type StableCountry = (typeof STABLE_COUNTRIES)[number];

/** Every country the stable has won in — the three above, plus Morocco (Buraak's UAE President Cup). */
export const WIN_COUNTRIES = [...RACING_COUNTRIES, "morocco"] as const;

export type WinCountry = (typeof WIN_COUNTRIES)[number];
