import { loadConfig, type ConfigSources } from '../lib/config/load-config.js';

const DUMMY_ACCOUNT = '123456789012';

function sources(
  context: Record<string, string> = {},
  env: Record<string, string> = {},
): ConfigSources {
  return { context: (key) => context[key], env };
}

describe('loadConfig', () => {
  it('reads the place from the shell and fills in the rest from the place', () => {
    const config = loadConfig(
      sources({}, { ALR_ENV: 'preview', ALR_ACCOUNT_ID: DUMMY_ACCOUNT }),
    );

    expect(config).toMatchObject({
      name: 'preview',
      account: DUMMY_ACCOUNT,
      region: 'eu-north-1',
      keepDataOnDelete: false,
    });
  });

  it('prefers the value given on the command line over the shell', () => {
    const config = loadConfig(
      sources(
        { env: 'production', account: '999999999999', region: 'eu-central-1' },
        {
          ALR_ENV: 'preview',
          ALR_ACCOUNT_ID: DUMMY_ACCOUNT,
          ALR_REGION: 'us-east-1',
        },
      ),
    );

    expect(config).toMatchObject({
      name: 'production',
      account: '999999999999',
      region: 'eu-central-1',
    });
  });

  it('keeps data on delete and turns on protection only in production', () => {
    const settings = (name: string) =>
      loadConfig(sources({ env: name, account: DUMMY_ACCOUNT }));

    expect(settings('production')).toMatchObject({
      databaseMultiZone: true,
      keepDataOnDelete: true,
    });
    for (const name of ['development', 'preview']) {
      expect(settings(name)).toMatchObject({
        databaseMultiZone: false,
        keepDataOnDelete: false,
      });
    }
  });

  it('puts production in the UAE and development and preview in Stockholm', () => {
    const region = (env: string) =>
      loadConfig(sources({ env, account: DUMMY_ACCOUNT })).region;

    expect(region('production')).toBe('me-central-1');
    expect(region('preview')).toBe('eu-north-1');
    expect(region('development')).toBe('eu-north-1');
  });

  it('keeps the development account in Stockholm until the move', () => {
    const config = loadConfig(
      sources({ env: 'development', account: DUMMY_ACCOUNT }),
    );

    expect(config.region).toBe('eu-north-1');
  });

  it.each([undefined, '', 'staging', 'Production'])(
    'refuses the place %j',
    (name) => {
      const context: Record<string, string> =
        name === undefined ? {} : { env: name };

      expect(() =>
        loadConfig(sources(context, { ALR_ACCOUNT_ID: DUMMY_ACCOUNT })),
      ).toThrow(/Choose where to build/);
    },
  );

  it.each([undefined, '', '1234', '12345678901a', '1234567890123'])(
    'refuses the account number %j',
    (account) => {
      const context: Record<string, string> =
        account === undefined ? {} : { account };

      expect(() => loadConfig(sources({ env: 'preview', ...context }))).toThrow(
        /12 digits/,
      );
    },
  );

  it.each(['mecentral1', 'ME-CENTRAL-1', 'me-central', 'me central 1'])(
    'refuses the region %j',
    (region) => {
      expect(() =>
        loadConfig(sources({ env: 'preview', account: DUMMY_ACCOUNT, region })),
      ).toThrow(/does not look like an AWS region/);
    },
  );
});
