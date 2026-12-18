import { ConsoleLogger, type INestApplication } from '@nestjs/common';
import { DrizzleQueryError } from 'drizzle-orm';
import { DatabaseError } from 'pg';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { ProfilesRepository } from '../src/profiles/profiles.repository.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

const EMAIL = 'hidden.person@example.com';
const FULL_NAME = 'Hidden Person';

describe('Unexpected errors (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  let written: string[];

  beforeAll(async () => {
    let db;
    ({ app, db } = await createTestApp());
    admin = (await seedStable(db, 'unexpected')).token.admin;
  });
  afterAll(() => app.close());

  beforeEach(() => {
    written = [];
    const record = (chunk: string | Uint8Array) => {
      written.push(String(chunk));
      return true;
    };
    vi.spyOn(process.stdout, 'write').mockImplementation(record);
    vi.spyOn(process.stderr, 'write').mockImplementation(record);
    // The test app is silent by default; this is the real server's one-line-per-log setup.
    app.useLogger(new ConsoleLogger({ json: true }));
  });
  afterEach(() => {
    app.useLogger(false);
    vi.restoreAllMocks();
  });

  it('answers 500 without details and logs no email or full name when a save fails unexpectedly', async () => {
    const driver = new DatabaseError('save refused', 100, 'error');
    driver.code = '23514';
    driver.detail = `Failing row contains (${EMAIL}, ${FULL_NAME}).`;
    const failedSave = new DrizzleQueryError(
      'insert into "app"."profiles" ("email", "full_name") values ($1, $2)',
      [EMAIL, FULL_NAME],
      driver,
    );
    const repository = app.get(ProfilesRepository);
    vi.spyOn(repository, 'invite').mockRejectedValueOnce(failedSave);

    const res = await request(app.getHttpServer())
      .post('/members')
      .set(as(admin))
      .send({ role: 'owner', fullName: FULL_NAME, email: EMAIL })
      .expect(500);

    expect(res.body).toEqual({
      statusCode: 500,
      message: 'Internal server error',
    });
    const log = written.join('');
    expect(log).toContain('"level":"error"');
    expect(log).toContain('"code":"23514"');
    expect(log).not.toContain(EMAIL);
    expect(log).not.toContain(FULL_NAME);
  });
});
