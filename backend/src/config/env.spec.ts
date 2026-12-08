import { envSchema } from './env.js';

const url = 'postgres://user:pass@localhost:5433/db';

describe('envSchema', () => {
  it('fills in the defaults and turns PORT into a number', () => {
    const env = envSchema.parse({ DATABASE_URL: url, PORT: '4000' });
    expect(env).toEqual({
      NODE_ENV: 'development',
      PORT: 4000,
      DATABASE_URL: url,
    });
  });

  it('stops the server when the database address is missing', () => {
    expect(envSchema.safeParse({}).success).toBe(false);
  });

  it('refuses an address that is not PostgreSQL', () => {
    expect(
      envSchema.safeParse({ DATABASE_URL: 'mysql://localhost/db' }).success,
    ).toBe(false);
  });

  it('refuses an unknown environment name', () => {
    expect(
      envSchema.safeParse({ DATABASE_URL: url, NODE_ENV: 'staging' }).success,
    ).toBe(false);
  });

  it('refuses a port outside the valid range', () => {
    expect(
      envSchema.safeParse({ DATABASE_URL: url, PORT: '70000' }).success,
    ).toBe(false);
  });
});
