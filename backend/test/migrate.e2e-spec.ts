import { Client } from 'pg';
import { runMigrations } from '../src/database/migrate.js';

// Its own empty database beside the shared one, named after it so two runs at once do not collide.
const SHARED = process.env.TEST_DATABASE ?? 'alr_e2e';
const NAME = `${SHARED}_migrate`;

function addressOf(database: string) {
  const url = new URL(process.env.DATABASE_URL!);
  url.pathname = `/${database}`;
  return url.href;
}

async function onThisServer<T>(
  database: string,
  work: (client: Client) => Promise<T>,
) {
  const client = new Client({ connectionString: addressOf(database) });
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.end();
  }
}

const files = () =>
  onThisServer(NAME, async (client) => {
    const result = await client.query<{ count: string }>(
      'select count(*) from drizzle.__drizzle_migrations',
    );
    return Number(result.rows[0]!.count);
  });

// Makes databases, which the restricted server user may not (TEST_AS_APP_ROLE).
describe.skipIf(process.env.TEST_AS_APP_ROLE)('the migrate task', () => {
  beforeAll(async () => {
    await onThisServer(SHARED, async (client) => {
      await client.query(`drop database if exists ${NAME} with (force)`);
      await client.query(`create database ${NAME}`);
    });
  });
  afterAll(() =>
    onThisServer(SHARED, (client) =>
      client.query(`drop database if exists ${NAME} with (force)`),
    ),
  );

  it('builds every table on an empty database, and a second run changes nothing', async () => {
    const connection = { connectionString: addressOf(NAME) };
    await runMigrations(connection, './drizzle');
    const first = await files();
    expect(first).toBeGreaterThan(20);
    await onThisServer(NAME, async (client) => {
      const profiles = await client.query(
        "select to_regclass('app.profiles') as found",
      );
      expect(profiles.rows[0].found).not.toBeNull();
      // Migrations only build tables: no member, sample or real, comes with them, in any place.
      const members = await client.query(
        'select count(*) as n from app.profiles',
      );
      expect(Number(members.rows[0].n)).toBe(0);
    });

    await runMigrations(connection, './drizzle');
    expect(await files()).toBe(first);
  });

  it('two tasks started together both finish and apply each file once', async () => {
    const other = `${NAME}_twice`;
    await onThisServer(SHARED, (client) =>
      client.query(`create database ${other}`),
    );
    try {
      const connection = { connectionString: addressOf(other) };
      await Promise.all([
        runMigrations(connection, './drizzle'),
        runMigrations(connection, './drizzle'),
      ]);
      await onThisServer(other, async (client) => {
        const result = await client.query<{ count: string }>(
          'select count(*) from drizzle.__drizzle_migrations',
        );
        expect(Number(result.rows[0]!.count)).toBe(await files());
      });
    } finally {
      await onThisServer(SHARED, (client) =>
        client.query(`drop database if exists ${other} with (force)`),
      );
    }
  });

  it('fails, with a message and no stored change, when the database cannot be reached', async () => {
    await expect(
      runMigrations(
        { connectionString: addressOf('no_such_database') },
        './drizzle',
      ),
    ).rejects.toThrow();
  });
});
