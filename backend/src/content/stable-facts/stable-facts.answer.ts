import type { stableFacts } from '../../database/schema/index.js';

type Row = typeof stableFacts.$inferSelect;

// The numbers as the contract words them (content-api.md, section 3), for the public answer and the admin's page alike.
export function stableFactsAnswer(row: Row) {
  return {
    horsesTotal: row.horsesTotal,
    stables: row.stables,
    countries: row.countries,
    winsTotal: row.winsTotal,
    uae: {
      wins: row.uaeWins,
      runs: row.uaeRuns,
      placings: row.uaePlacings,
      prizeAed: row.uaePrizeAed,
    },
    europe: {
      franceWins: row.franceWins,
      ukWins: row.ukWins,
      placings: row.europePlacings,
    },
    asOf: row.asOf,
  };
}
