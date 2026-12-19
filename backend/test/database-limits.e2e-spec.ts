import { sql } from 'drizzle-orm';

describe('Database limits (e2e)', () => {
  afterEach(() => vi.unstubAllEnvs());

  // The setting is read when the app module loads, so the test loads a fresh copy with its own value.
  async function start() {
    vi.resetModules();
    vi.stubEnv('DATABASE_STATEMENT_TIMEOUT_MS', '200');
    const { createTestApp } = await import('./support/test-app.js');
    return createTestApp();
  }

  it('cuts off a query that runs too long, so one slow request cannot hold a connection', async () => {
    const { app, db } = await start();
    try {
      await expect(db.execute(sql`select pg_sleep(2)`)).rejects.toThrow();
      await expect(db.execute(sql`select 1`)).resolves.toBeDefined();
    } finally {
      await app.close();
    }
  });
});
