import { envSchema } from './env.js';

const url = 'postgres://user:pass@localhost:5433/db';
const cognito = {
  COGNITO_USER_POOL_ID: 'eu-north-1_abc123XYZ',
  COGNITO_CLIENT_ID: 'abc123',
};

describe('envSchema', () => {
  it('fills in the defaults and turns PORT into a number', () => {
    const env = envSchema.parse({
      ...cognito,
      NODE_ENV: 'development',
      DATABASE_URL: url,
      PORT: '4000',
    });
    expect(env).toEqual({
      NODE_ENV: 'development',
      PORT: 4000,
      DATABASE_URL: url,
      DATABASE_SSL: false,
      CORS_ORIGINS: [],
      DATABASE_POOL_MAX: 10,
      DATABASE_STATEMENT_TIMEOUT_MS: 5000,
      DATABASE_CONNECT_TIMEOUT_MS: 3000,
      ...cognito,
    });
  });

  it('stops the server when the database address is missing', () => {
    expect(envSchema.safeParse({ ...cognito, NODE_ENV: 'test' }).success).toBe(
      false,
    );
  });

  it('stops the server when the environment name is missing, so /docs never shows by mistake', () => {
    expect(envSchema.safeParse({ ...cognito, DATABASE_URL: url }).success).toBe(
      false,
    );
  });

  it('takes the password apart from the address, but never twice', () => {
    const base = { ...cognito, NODE_ENV: 'development' };
    expect(
      envSchema.safeParse({
        ...base,
        DATABASE_URL: 'postgres://alr_app@localhost:5433/alr',
        DATABASE_PASSWORD: 'secret-from-aws',
      }).success,
    ).toBe(true);
    expect(
      envSchema.safeParse({
        ...base,
        DATABASE_URL: url,
        DATABASE_PASSWORD: 'secret-from-aws',
      }).success,
    ).toBe(false);
  });

  it('refuses an address that is not PostgreSQL', () => {
    expect(
      envSchema.safeParse({
        ...cognito,
        NODE_ENV: 'test',
        DATABASE_URL: 'mysql://localhost/db',
      }).success,
    ).toBe(false);
  });

  it('refuses an unknown environment name', () => {
    expect(
      envSchema.safeParse({
        ...cognito,
        DATABASE_URL: url,
        NODE_ENV: 'staging',
      }).success,
    ).toBe(false);
  });

  it('refuses a port outside the valid range', () => {
    expect(
      envSchema.safeParse({
        ...cognito,
        NODE_ENV: 'test',
        DATABASE_URL: url,
        PORT: '70000',
      }).success,
    ).toBe(false);
  });

  it('reads the allowed websites as a list, https only', () => {
    const env = envSchema.parse({
      ...cognito,
      NODE_ENV: 'test',
      DATABASE_URL: url,
      CORS_ORIGINS: 'https://alleithracing.com, https://www.alleithracing.com',
    });
    expect(env.CORS_ORIGINS).toEqual([
      'https://alleithracing.com',
      'https://www.alleithracing.com',
    ]);
    expect(
      envSchema.safeParse({
        ...cognito,
        NODE_ENV: 'test',
        DATABASE_URL: url,
        CORS_ORIGINS: 'http://a.com',
      }).success,
    ).toBe(false);
  });

  it('stops the server when a Cognito setting is missing or not a Cognito id', () => {
    const base = { NODE_ENV: 'test', DATABASE_URL: url };
    expect(envSchema.safeParse(base).success).toBe(false);
    expect(
      envSchema.safeParse({ ...base, ...cognito, COGNITO_USER_POOL_ID: 'abc' })
        .success,
    ).toBe(false);
    expect(
      envSchema.safeParse({ ...base, ...cognito, COGNITO_CLIENT_ID: 'ABC-1' })
        .success,
    ).toBe(false);
  });

  it.each(['development', 'test'])(
    'refuses "%s" with a database that is not on this computer, so the production guards and /docs never change on a real server',
    (name) => {
      const base = { ...cognito, NODE_ENV: name, DATABASE_SSL: 'true' };
      expect(
        envSchema.safeParse({
          ...base,
          DATABASE_URL: 'postgres://u:p@db.example.com:5432/alr',
        }).success,
      ).toBe(false);
      expect(envSchema.safeParse({ ...base, DATABASE_URL: url }).success).toBe(
        true,
      );
    },
  );

  it('stops a production server that forgot TRUSTED_PROXIES or set it to 0, so visitors are never lumped into one rate-limit bucket', () => {
    const base = {
      ...cognito,
      NODE_ENV: 'production',
      APP_ENV: 'production',
      DATABASE_URL: url,
      ORIGIN_SECRET: 'x'.repeat(32),
    };
    for (const proxies of [undefined, '', '0'])
      expect(
        envSchema.safeParse({ ...base, TRUSTED_PROXIES: proxies }).success,
      ).toBe(false);
    expect(
      envSchema.parse({ ...base, TRUSTED_PROXIES: '1' }).TRUSTED_PROXIES,
    ).toBe(1);
  });

  it('leaves TRUSTED_PROXIES unset outside production, which the app reads as 0', () => {
    expect(
      envSchema.parse({ ...cognito, NODE_ENV: 'test', DATABASE_URL: url })
        .TRUSTED_PROXIES,
    ).toBeUndefined();
  });

  it('stops a database that is not on this computer unless TLS is on', () => {
    const base = {
      ...cognito,
      NODE_ENV: 'production',
      APP_ENV: 'production',
      TRUSTED_PROXIES: '1',
      ORIGIN_SECRET: 'x'.repeat(32),
      DATABASE_URL: 'postgres://u:p@db.example.com:5432/alr',
    };
    expect(envSchema.safeParse(base).success).toBe(false);
    expect(
      envSchema.safeParse({ ...base, DATABASE_SSL: 'false' }).success,
    ).toBe(false);
    expect(
      envSchema.parse({ ...base, DATABASE_SSL: 'true' }).DATABASE_SSL,
    ).toBe(true);
  });

  it('refuses TLS choices written inside the database address, which the pg library would let win', () => {
    const base = { ...cognito, NODE_ENV: 'test', DATABASE_SSL: 'true' };
    for (const query of ['sslmode=disable', 'ssl=false', 'sslrootcert=x'])
      expect(
        envSchema.safeParse({
          ...base,
          DATABASE_URL: `postgres://u:p@db.example.com/alr?${query}`,
        }).success,
      ).toBe(false);
  });

  it('stops a production server without ORIGIN_SECRET, or with a short one', () => {
    const base = {
      ...cognito,
      NODE_ENV: 'production',
      APP_ENV: 'production',
      DATABASE_URL: url,
      TRUSTED_PROXIES: '1',
    };
    expect(envSchema.safeParse(base).success).toBe(false);
    expect(
      envSchema.safeParse({ ...base, ORIGIN_SECRET: 'short' }).success,
    ).toBe(false);
    expect(
      envSchema.parse({ ...base, ORIGIN_SECRET: 'x'.repeat(32) }).ORIGIN_SECRET,
    ).toBe('x'.repeat(32));
  });

  it('needs no ORIGIN_SECRET on this computer or in tests, where no gateway exists', () => {
    expect(
      envSchema.parse({
        ...cognito,
        NODE_ENV: 'development',
        DATABASE_URL: url,
      }).ORIGIN_SECRET,
    ).toBeUndefined();
  });

  describe('APP_ENV, the place a server belongs to', () => {
    const deployed = {
      ...cognito,
      NODE_ENV: 'production',
      TRUSTED_PROXIES: '1',
      ORIGIN_SECRET: 'x'.repeat(32),
      DATABASE_URL: 'postgres://u:p@db.example.com:5432/alr',
      DATABASE_SSL: 'true',
    };

    it.each(['preview', 'production'])(
      'lets a deployed server be %s',
      (name) => {
        expect(envSchema.parse({ ...deployed, APP_ENV: name }).APP_ENV).toBe(
          name,
        );
      },
    );

    it.each([undefined, '', 'Preview', 'staging', 'live'])(
      'stops a deployed server whose APP_ENV is %j, so it can never guess where it is',
      (name) => {
        expect(
          envSchema.safeParse({ ...deployed, APP_ENV: name }).success,
        ).toBe(false);
      },
    );

    it.each(['preview', 'production'])(
      'stops a computer or a test run that says it is %s',
      (name) => {
        for (const nodeEnv of ['development', 'test'])
          expect(
            envSchema.safeParse({
              ...cognito,
              NODE_ENV: nodeEnv,
              DATABASE_URL: url,
              APP_ENV: name,
            }).success,
          ).toBe(false);
      },
    );

    it('lets a computer say development or nothing', () => {
      for (const name of [undefined, 'development'])
        expect(
          envSchema.safeParse({
            ...cognito,
            NODE_ENV: 'development',
            DATABASE_URL: url,
            APP_ENV: name,
          }).success,
        ).toBe(true);
    });
  });

  it('starts without a translation key, and treats a blank one as missing', () => {
    const base = {
      ...cognito,
      NODE_ENV: 'development',
      DATABASE_URL: url,
    };
    const none = envSchema.parse(base);
    expect(none.OPENAI_API_KEY).toBeUndefined();
    const blank = envSchema.parse({
      ...base,
      OPENAI_API_KEY: '',
      OPENAI_TRANSLATION_MODEL: '',
    });
    expect(blank.OPENAI_API_KEY).toBeUndefined();
    expect(blank.OPENAI_TRANSLATION_MODEL).toBeUndefined();
    const set = envSchema.parse({
      ...base,
      OPENAI_API_KEY: 'sk-abc',
      OPENAI_TRANSLATION_MODEL: 'gpt-6.1-terra',
    });
    expect(set.OPENAI_API_KEY).toBe('sk-abc');
    expect(set.OPENAI_TRANSLATION_MODEL).toBe('gpt-6.1-terra');
  });

  it('refuses a model name with odd characters', () => {
    expect(
      envSchema.safeParse({
        ...cognito,
        NODE_ENV: 'development',
        DATABASE_URL: url,
        OPENAI_TRANSLATION_MODEL: 'a b/../c',
      }).success,
    ).toBe(false);
  });
});

describe('PUSH_APNS_APPLICATION_ARN', () => {
  const base = {
    ...cognito,
    NODE_ENV: 'development',
    DATABASE_URL: url,
  };
  const good = 'arn:aws:sns:eu-north-1:123456789012:app/APNS/alr-preview-ios';

  it('is optional, and an empty value means not set', () => {
    expect(envSchema.parse(base).PUSH_APNS_APPLICATION_ARN).toBeUndefined();
    expect(
      envSchema.parse({ ...base, PUSH_APNS_APPLICATION_ARN: '' })
        .PUSH_APNS_APPLICATION_ARN,
    ).toBeUndefined();
  });

  it('takes an Apple push application address, production or sandbox', () => {
    expect(
      envSchema.parse({ ...base, PUSH_APNS_APPLICATION_ARN: good })
        .PUSH_APNS_APPLICATION_ARN,
    ).toBe(good);
    expect(
      envSchema.safeParse({
        ...base,
        PUSH_APNS_APPLICATION_ARN: good.replace('/APNS/', '/APNS_SANDBOX/'),
      }).success,
    ).toBe(true);
  });

  it.each([
    'arn:aws:sns:eu-north-1:123456789012:app/GCM/alr-preview-android',
    'arn:aws:sns:eu-north-1:123456789012:a-topic',
    'arn:aws:sns:eu-north-1:123456789012:app/APNS/*',
    'arn:aws:sns:eu-north-1:123:app/APNS/alr-preview-ios',
    'not an address',
  ])('stops the server for %s', (value) => {
    expect(
      envSchema.safeParse({ ...base, PUSH_APNS_APPLICATION_ARN: value })
        .success,
    ).toBe(false);
  });
});
