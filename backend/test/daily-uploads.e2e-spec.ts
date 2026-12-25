import type { INestApplication } from '@nestjs/common';
import { eq, sql } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  DAILY_UPLOAD_BYTES,
  DAILY_UPLOAD_FILES,
  dailyUploads,
  wins,
} from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

const today = sql<string>`(now() at time zone 'Asia/Dubai')::date`;
const PHOTO = { contentType: 'image/jpeg', bytes: 1000 };

// Two copies of the server on one database, as on AWS when it is busy.
describe('How much one member may upload in a day (e2e, issue #557)', () => {
  let app: INestApplication<App>;
  let second: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;

  const ask = (
    token: string,
    path = '/updates/uploads',
    { body = PHOTO, server = app }: { body?: object; server?: typeof app } = {},
  ) => request(server.getHttpServer()).post(path).set(as(token)).send(body);
  const used = async (profileId: string) => {
    const [row] = await db
      .select({ files: dailyUploads.files, bytes: dailyUploads.bytes })
      .from(dailyUploads)
      .where(eq(dailyUploads.profileId, profileId));
    return row;
  };
  const setUsed = (
    profileId: string,
    { files = 1, bytes = 1, day = today }: Record<string, any>,
  ) =>
    db
      .insert(dailyUploads)
      .values({ profileId, day, files, bytes })
      .onConflictDoUpdate({
        target: dailyUploads.profileId,
        set: { day, files, bytes },
      });

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    ({ app: second } = await createTestApp());
    s = await seedStable(db, 'uploadday');
  });
  afterAll(async () => {
    await db.delete(wins).where(eq(wins.slug, 'uploadday-win'));
    await app.close();
    await second.close();
  });

  it('counts each link and its size, and not a request that was refused', async () => {
    await ask(s.token.one).expect(201);
    await ask(s.token.one, undefined, {
      body: { contentType: 'video/mp4', bytes: 5000 },
    }).expect(201);
    await ask(s.token.one, undefined, {
      body: { contentType: 'image/gif', bytes: 5000 },
    }).expect(400);
    await ask(s.token.owner).expect(403);

    expect(await used(s.accounts.one.id)).toEqual({ files: 2, bytes: 6000 });
    expect(await used(s.accounts.owner.id)).toBeUndefined();
  });

  it('gives the last file of the day once, even when two servers are asked at the same moment', async () => {
    await setUsed(s.accounts.one.id, { files: DAILY_UPLOAD_FILES - 1 });
    const answers = await Promise.all(
      [app, second, app, second].map((server) =>
        ask(s.token.one, undefined, { server }),
      ),
    );
    expect(answers.map((res) => res.status).sort()).toEqual([
      201, 429, 429, 429,
    ]);
    expect((await used(s.accounts.one.id))?.files).toBe(DAILY_UPLOAD_FILES);
    // Another trainer has a day of their own.
    await ask(s.token.two).expect(201);
  });

  it('stops at the size too, and still takes a smaller file that fits', async () => {
    await setUsed(s.accounts.one.id, { bytes: DAILY_UPLOAD_BYTES - 1000 });
    await ask(s.token.one, undefined, {
      body: { contentType: 'image/jpeg', bytes: 1001 },
    })
      .expect(429)
      .expect(({ body }) => expect(body.errorCode).toBe('daily_upload_limit'));
    await ask(s.token.one).expect(201);
    expect((await used(s.accounts.one.id))?.bytes).toBe(DAILY_UPLOAD_BYTES);
  });

  it('starts again the next day', async () => {
    await setUsed(s.accounts.one.id, {
      files: DAILY_UPLOAD_FILES,
      bytes: DAILY_UPLOAD_BYTES,
      day: sql`${today} - 1`,
    });
    await ask(s.token.one).expect(201);
    expect(await used(s.accounts.one.id)).toEqual({ files: 1, bytes: 1000 });
  });

  it('counts every address that gives a link, the admin ones too', async () => {
    const [win] = await db
      .insert(wins)
      .values({
        slug: 'uploadday-win',
        horseId: s.publicHorse.id,
        raceDate: '2025-01-01',
        country: 'uae',
        raceNameEn: 'Test Stakes',
        raceNameAr: 'سباق',
        racecourseEn: 'Meydan',
        racecourseAr: 'ميدان',
        categoryEn: 'Maiden',
        categoryAr: 'مبتدئين',
        reportEn: 'Won.',
        reportAr: 'فاز.',
      })
      .returning({ id: wins.id });
    const places: [string, string, string][] = [
      [s.token.one, s.accounts.one.id, '/updates/uploads'],
      [s.token.one, s.accounts.one.id, `/horses/${s.horseOne.id}/photo/upload`],
      [s.token.owner, s.accounts.owner.id, '/me/photo/upload'],
      [
        s.token.admin,
        s.accounts.admin.id,
        `/admin/content/trainers/${s.teamOne.id}/photo/upload`,
      ],
      [
        s.token.admin,
        s.accounts.admin.id,
        `/admin/content/wins/${win!.id}/photo/upload`,
      ],
      [
        s.token.admin,
        s.accounts.admin.id,
        `/admin/content/wins/${win!.id}/news-photo/upload`,
      ],
    ];
    for (const [token, id, path] of places) {
      await setUsed(id, { files: DAILY_UPLOAD_FILES - 1 });
      await ask(token, path).expect(201);
      await ask(token, path).expect(429);
    }
  });
});
