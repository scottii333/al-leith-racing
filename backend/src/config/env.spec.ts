import { envSchema } from './env.js';

const url = 'postgres://user:pass@localhost:5433/db';

describe('envSchema', () => {
  it('fills in the defaults and turns PORT into a number', () => {
    const env = envSchema.parse({
      NODE_ENV: 'development',
      DATABASE_URL: url,
      PORT: '4000',
    });
    expect(env).toEqual({
      NODE_ENV: 'development',
      PORT: 4000,
      DATABASE_URL: url,
      CORS_ORIGINS: [],
    });
  });

  it('stops the server when the database address is missing', () => {
    expect(envSchema.safeParse({ NODE_ENV: 'test' }).success).toBe(false);
  });

  it('stops the server when the environment name is missing, so /docs never shows by mistake', () => {
    expect(envSchema.safeParse({ DATABASE_URL: url }).success).toBe(false);
  });

  it('refuses an address that is not PostgreSQL', () => {
    expect(
      envSchema.safeParse({
        NODE_ENV: 'test',
        DATABASE_URL: 'mysql://localhost/db',
      }).success,
    ).toBe(false);
  });

  it('refuses an unknown environment name', () => {
    expect(
      envSchema.safeParse({ DATABASE_URL: url, NODE_ENV: 'staging' }).success,
    ).toBe(false);
  });

  it('refuses a port outside the valid range', () => {
    expect(
      envSchema.safeParse({
        NODE_ENV: 'test',
        DATABASE_URL: url,
        PORT: '70000',
      }).success,
    ).toBe(false);
  });

  it('reads the allowed websites as a list, https only', () => {
    const env = envSchema.parse({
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
        NODE_ENV: 'test',
        DATABASE_URL: url,
        CORS_ORIGINS: 'http://a.com',
      }).success,
    ).toBe(false);
  });
});
