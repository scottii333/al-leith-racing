import { previewSeedRefusal, REFUSALS } from './preview-seed.safety.js';

const url = 'postgres://alr:pw@alr.abc123.me-central-1.rds.amazonaws.com/alr';

describe('previewSeedRefusal', () => {
  it('allows exactly preview with a PostgreSQL address', () => {
    expect(
      previewSeedRefusal({ APP_ENV: 'preview', DATABASE_URL: url }),
    ).toBeUndefined();
    expect(
      previewSeedRefusal({
        APP_ENV: 'preview',
        DATABASE_URL: 'postgresql://alr:pw@localhost:5433/alr',
      }),
    ).toBeUndefined();
  });

  it('refuses production, with its own words', () => {
    expect(
      previewSeedRefusal({ APP_ENV: 'production', DATABASE_URL: url }),
    ).toBe(REFUSALS.production);
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['development', 'development'],
    ['capitalised', 'Preview'],
    ['padded', ' preview'],
    ['a longer word', 'preview-2'],
    ['a made-up name', 'staging'],
  ])('refuses an APP_ENV that is %s', (_, appEnv) => {
    expect(previewSeedRefusal({ APP_ENV: appEnv, DATABASE_URL: url })).toBe(
      REFUSALS.notPreview,
    );
  });

  it.each([
    ['a missing address', undefined],
    ['text that is not an address', 'rds'],
    ['another kind of database', 'mysql://alr:pw@localhost:3306/alr'],
  ])('refuses %s', (_, database) => {
    expect(
      previewSeedRefusal({ APP_ENV: 'preview', DATABASE_URL: database }),
    ).toBe(REFUSALS.noDatabase);
  });

  it('never repeats the address or its password', () => {
    for (const env of [
      { APP_ENV: 'production', DATABASE_URL: 'postgres://alr:s3cret@db.x/alr' },
      { APP_ENV: 'nope', DATABASE_URL: 'postgres://alr:s3cret@db.x/alr' },
    ]) {
      const answer = previewSeedRefusal(env)!;
      expect(answer).not.toContain('s3cret');
      expect(answer).not.toContain('db.x');
    }
  });
});
