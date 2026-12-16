import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { inArray, isNull, sql } from 'drizzle-orm';
import type { Database } from '../src/database/database.js';
import { updates } from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

describe('Unseen updates (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();

  // Posting needs the file storage (S3), so the test writes updates straight into the database.
  async function postUpdates(count = 1) {
    const rows = await db
      .insert(updates)
      .values(
        Array.from({ length: count }, () => ({
          trainerId: s.accounts.one.id,
          horseId: s.horseOne.id,
          postedBy: s.accounts.one.id,
        })),
      )
      .returning({ id: updates.id });
    return rows.map((row) => row.id);
  }

  const unseen = async (token: string) => {
    const res = await request(server())
      .get('/updates/unseen-count')
      .set(as(token))
      .expect(200);
    return res.body as { count: number };
  };
  const markSeen = (token: string) =>
    request(server()).post('/updates/seen').set(as(token)).expect(204);

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'unseen');
  });
  afterAll(() => app.close());

  it('counts every shown update for someone who never opened Updates, then none once they have (issue #296)', async () => {
    const ids = await postUpdates(2);
    try {
      const [{ shown }] = (await db
        .select({ shown: sql<number>`least(count(*)::int, 100)` })
        .from(updates)
        .where(isNull(updates.deletedAt))) as [{ shown: number }];
      expect(shown).toBeGreaterThanOrEqual(2);
      for (const token of [s.token.owner, s.token.admin]) {
        expect(await unseen(token)).toEqual({ count: shown });
      }

      await markSeen(s.token.owner);
      expect(await unseen(s.token.owner)).toEqual({ count: 0 });
      // Each person has their own "last opened": the admin's number is untouched.
      expect(await unseen(s.token.admin)).toEqual({ count: shown });
    } finally {
      await db.delete(updates).where(inArray(updates.id, ids));
    }
  });

  it('counts an update posted after opening Updates, but never a removed one', async () => {
    await markSeen(s.token.owner);
    await markSeen(s.token.admin);
    const [first] = await postUpdates();
    try {
      expect(await unseen(s.token.owner)).toEqual({ count: 1 });
      expect(await unseen(s.token.admin)).toEqual({ count: 1 });

      await request(server())
        .delete(`/updates/${first}`)
        .set(as(s.token.admin))
        .expect(204);
      expect(await unseen(s.token.owner)).toEqual({ count: 0 });

      await markSeen(s.token.owner);
      expect(await unseen(s.token.owner)).toEqual({ count: 0 });
    } finally {
      await db.delete(updates).where(inArray(updates.id, [first!]));
    }
  });

  it('stops counting at 100, which the app shows as "99+"', async () => {
    await markSeen(s.token.owner);
    const ids = await postUpdates(101);
    try {
      expect(await unseen(s.token.owner)).toEqual({ count: 100 });
    } finally {
      await db.delete(updates).where(inArray(updates.id, ids));
    }
  });

  it('never gives a trainer the number, and needs a sign-in', async () => {
    await request(server())
      .get('/updates/unseen-count')
      .set(as(s.token.one))
      .expect(403);
    await request(server())
      .post('/updates/seen')
      .set(as(s.token.one))
      .expect(403);
    await request(server()).get('/updates/unseen-count').expect(401);
    await request(server()).post('/updates/seen').expect(401);
  });
});
