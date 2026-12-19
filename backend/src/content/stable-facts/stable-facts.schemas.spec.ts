import { stableFactsSchema } from './stable-facts.schemas.js';

const good = {
  horsesTotal: 103,
  stables: 14,
  countries: 4,
  winsTotal: 29,
  uae: { wins: 16, runs: 82, placings: 19, prizeAed: 2_280_470 },
  europe: { franceWins: 8, ukWins: 5, placings: 28 },
  asOf: '2026-12-12',
  expectedVersion: 1,
};

describe('The stable numbers a write may send', () => {
  it('accepts the whole set', () => {
    expect(stableFactsSchema.safeParse(good).success).toBe(true);
  });

  it('refuses a key that is not in the list, at any depth', () => {
    expect(stableFactsSchema.safeParse({ ...good, version: 3 }).success).toBe(
      false,
    );
    expect(
      stableFactsSchema.safeParse({ ...good, uae: { ...good.uae, extra: 1 } })
        .success,
    ).toBe(false);
  });

  it.each([
    ['horsesTotal', { horsesTotal: 10_000 }],
    ['stables', { stables: 1_000 }],
    ['countries', { countries: 100 }],
    ['winsTotal', { winsTotal: -1 }],
    ['a fraction', { stables: 1.5 }],
    ['a string', { stables: '14' }],
    ['uae.runs', { uae: { ...good.uae, runs: 100_000 } }],
    ['uae.prizeAed', { uae: { ...good.uae, prizeAed: 2_000_000_001 } }],
    ['europe.ukWins', { europe: { ...good.europe, ukWins: 10_000 } }],
  ])('refuses %s out of its limit', (_name, change) => {
    expect(stableFactsSchema.safeParse({ ...good, ...change }).success).toBe(
      false,
    );
  });

  it('refuses a date in the future, a date that does not exist and text', () => {
    expect(
      stableFactsSchema.safeParse({ ...good, asOf: '2999-01-01' }).success,
    ).toBe(false);
    expect(
      stableFactsSchema.safeParse({ ...good, asOf: '2026-02-30' }).success,
    ).toBe(false);
    expect(
      stableFactsSchema.safeParse({ ...good, asOf: 'yesterday' }).success,
    ).toBe(false);
  });

  it('needs a version of 1 or more', () => {
    expect(
      stableFactsSchema.safeParse({ ...good, expectedVersion: 0 }).success,
    ).toBe(false);
    const { expectedVersion: _, ...without } = good;
    expect(stableFactsSchema.safeParse(without).success).toBe(false);
  });
});
