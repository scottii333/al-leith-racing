import { devSeedRefusal, REFUSALS } from './dev-test-updates.safety.js';

const local = 'postgres://alr:alr_local_only@localhost:5433/alr';

describe('devSeedRefusal', () => {
  it.each([
    ['localhost', local],
    ['127.0.0.1', 'postgres://alr:pw@127.0.0.1:5433/alr'],
    ['::1', 'postgresql://alr:pw@[::1]:5433/alr'],
  ])('allows a development database on %s', (_, url) => {
    expect(
      devSeedRefusal({ NODE_ENV: 'development', DATABASE_URL: url }),
    ).toBeUndefined();
  });

  it.each([
    ['production', 'production'],
    ['the test settings', 'test'],
    ['a missing NODE_ENV', undefined],
  ])('refuses %s, even on this computer', (_, nodeEnv) => {
    expect(devSeedRefusal({ NODE_ENV: nodeEnv, DATABASE_URL: local })).toBe(
      REFUSALS.notDevelopment,
    );
  });

  it.each(['preview', 'production', 'Preview'])(
    'refuses a computer that says APP_ENV=%j',
    (appEnv) => {
      expect(
        devSeedRefusal({
          NODE_ENV: 'development',
          APP_ENV: appEnv,
          DATABASE_URL: local,
        }),
      ).toBe(REFUSALS.notDevelopment);
    },
  );

  it('allows APP_ENV=development on this computer', () => {
    expect(
      devSeedRefusal({
        NODE_ENV: 'development',
        APP_ENV: 'development',
        DATABASE_URL: local,
      }),
    ).toBeUndefined();
  });

  it.each([
    [
      'an AWS database',
      'postgres://alr:pw@alr.abc123.me-central-1.rds.amazonaws.com:5432/alr',
    ],
    [
      'a name that starts like localhost',
      'postgres://alr:pw@localhost.example.com:5432/alr',
    ],
    [
      'another computer on the Wi-Fi',
      'postgres://alr:pw@192.168.1.20:5433/alr',
    ],
    ['a remote address hidden in ?host=', `${local}?host=db.example.com`],
    ['a remote address hidden in ?hostaddr=', `${local}?hostaddr=10.0.0.5`],
  ])('refuses %s', (_, url) => {
    expect(devSeedRefusal({ NODE_ENV: 'development', DATABASE_URL: url })).toBe(
      REFUSALS.notLocal,
    );
  });

  it.each([
    ['a missing address', undefined],
    ['text that is not an address', 'localhost'],
    ['another kind of database', 'mysql://alr:pw@localhost:3306/alr'],
  ])('refuses %s', (_, url) => {
    expect(devSeedRefusal({ NODE_ENV: 'development', DATABASE_URL: url })).toBe(
      REFUSALS.noDatabase,
    );
  });

  it('never repeats the address or its password in the answer', () => {
    const remote = 'postgres://alr:s3cret@db.example.com:5432/alr';
    const answer = devSeedRefusal({
      NODE_ENV: 'development',
      DATABASE_URL: remote,
    });
    expect(answer).not.toContain('s3cret');
    expect(answer).not.toContain('db.example.com');
  });
});
