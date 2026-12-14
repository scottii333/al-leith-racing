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
 * The owner's results figures (October 2026), shown in "Results at a glance" on Wins, the same
 * as the website's Achievements summary (client/src/lib/stable-stats.ts). They are the owner's
 * own count, so they are larger than the list of wins with full race records.
 */
export const OWNER_RESULTS = {
  uae: { wins: 16, runs: 53, placings: 11, prizeMoneyAed: 1_554_510 },
  europe: { franceWins: 8, ukWins: 5, placings: 28 },
} as const;
