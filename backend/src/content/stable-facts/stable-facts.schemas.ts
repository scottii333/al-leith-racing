import { z } from 'zod';
import { uaeToday } from '../../common/uae-date.js';

const figure = (max: number) => z.number().int().min(0).max(max);

// The admin sends every figure each time, with the version it was looking at; the database repeats the limits.
export const stableFactsSchema = z.strictObject({
  horsesTotal: figure(9_999),
  stables: figure(999),
  countries: figure(99),
  winsTotal: figure(9_999),
  uae: z.strictObject({
    wins: figure(9_999),
    runs: figure(99_999),
    placings: figure(9_999),
    prizeAed: figure(2_000_000_000),
  }),
  europe: z.strictObject({
    franceWins: figure(9_999),
    ukWins: figure(9_999),
    placings: figure(9_999),
  }),
  asOf: z.iso
    .date()
    .refine((date) => date <= uaeToday(), 'The date is in the future'),
  expectedVersion: z.number().int().min(1).max(2_147_483_647),
});
export type StableFactsInput = z.infer<typeof stableFactsSchema>;
