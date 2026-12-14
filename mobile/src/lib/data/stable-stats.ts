/**
 * The stable's headline numbers from the website's About page (the owner's figures, October 2026,
 * plus the wins of Majd Al Leith, Mossoul, Ezz Al Leith and Al Leith Warrior from 20 to 28 November 2026,
 * Al Leith Shadow on 4 December 2026 and Al Laith on 12 December 2026),
 * later from our server. The horse total is "at least", so it always shows with a "+".
 */
export const STABLE_STATS = {
  horses: 103,
  stables: 14,
  /** Libya, the UAE, the UK and France. */
  countries: 4,
  /** Wins in the UAE (16), France (8) and the UK (5) since July 2025. */
  wins: 29,
} as const;

/** The numbers as shown on screen, in the order of the website: horses get a "+". */
export function getStatFigures(): { key: keyof typeof STABLE_STATS; value: string }[] {
  return [
    { key: 'horses', value: `${STABLE_STATS.horses}+` },
    { key: 'stables', value: String(STABLE_STATS.stables) },
    { key: 'countries', value: String(STABLE_STATS.countries) },
    { key: 'wins', value: String(STABLE_STATS.wins) },
  ];
}

/**
 * "Results at a glance" on Wins: the UAE figures are the Emirates Racing Authority's to 12 December 2026,
 * and Europe stays the owner's own count (docs/wins-screen.md says how they add up).
 */
export const OWNER_RESULTS = {
  uae: { wins: 16, runs: 82, placings: 19, prizeMoneyAed: 2_280_470 },
  europe: { franceWins: 8, ukWins: 5, placings: 28 },
} as const;
