import type { INestApplication } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  auditLog,
  contentHorses,
  notifications,
  stableFacts,
  wins,
} from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import type { FakeMediaStorage } from './support/fake-media-storage.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';

const BASE = '/admin/content/wins';

// Every route allows 20 uses a minute per account, so the counts stay low and the limit test comes last.
describe('Content wins, admin routes (e2e, decision 0092)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let storage: FakeMediaStorage;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const publicSlugs = async () =>
    (
      (await request(server()).get('/content').expect(200)).body.wins as {
        slug: string;
      }[]
    ).map((win) => win.slug);

  const win = (fields: Record<string, unknown> = {}) => ({
    horseId: s.publicHorse.id,
    trainerIds: [s.teamOne.id],
    raceDate: daysFromToday(-10),
    country: 'uae',
    grade: 'G3',
    winningTime: '1:12.90',
    odds: '12/1',
    raceNameEn: 'Test Stakes',
    racecourseEn: 'Meydan',
    categoryEn: 'Group 3 · UAE',
    distanceEn: '1,200m',
    reportEn: 'Won over 1,200m on dirt.',
    ...fields,
  });
  // What the fake translator writes: every Latin letter becomes an Arabic one.
  const arabic = (text: string) => text.replace(/[A-Za-z]/g, 'ب');
  // What the app sends back after reading an item: the English keys only, plus the version it saw.
  const NOT_EDITABLE = [
    'id',
    'slug',
    'hidden',
    'version',
    'updatedAt',
    'photoUrl',
    'newsPhotoUrl',
    'otherTrainerAr',
    'goingAr',
    'raceNameAr',
    'racecourseAr',
    'categoryAr',
    'distanceAr',
    'jockeyAr',
    'marginAr',
    'reportAr',
    'photoAltAr',
    'newsPhotoAltAr',
  ];
  const bodyOf = (
    item: Record<string, unknown>,
    change: Record<string, unknown> = {},
  ) => ({
    ...Object.fromEntries(
      Object.entries(item).filter(([key]) => !NOT_EDITABLE.includes(key)),
    ),
    expectedVersion: item['version'],
    ...change,
  });
  const read = async (id: string) =>
    (await list().expect(200)).body.items.find(
      (w: { id: string }) => w.id === id,
    );
  const add = (token: string, fields?: Record<string, unknown>) =>
    request(server()).post(BASE).set(as(token)).send(win(fields));
  const edit = (id: string, fields: Record<string, unknown>, token?: string) =>
    request(server())
      .patch(`${BASE}/${id}`)
      .set(as(token ?? s.token.admin))
      .send(fields);
  const list = (token = s.token.admin) =>
    request(server()).get(BASE).set(as(token));
  const audit = (id: string) =>
    db
      .select({ action: auditLog.action, details: auditLog.details })
      .from(auditLog)
      .where(and(eq(auditLog.targetTable, 'wins'), eq(auditLog.targetId, id)))
      .orderBy(auditLog.id);
  const newWinNotices = async (token: string) =>
    (
      await request(server()).get('/notifications').set(as(token)).expect(200)
    ).body.items.filter((n: { kind: string }) => n.kind === 'newWin').length;

  // Asks for a link, then plays the phone: the file lands in the fake storage.
  const upload = async (path: string, token = s.token.admin) => {
    const { key } = (
      await request(server())
        .post(path)
        .set(as(token))
        .send({ contentType: 'image/png', bytes: 2000 })
        .expect(201)
    ).body as { key: string };
    storage.files.set(key, { bytes: 2000, contentType: 'image/png' });
    return key;
  };

  let first: { id: string; slug: string; version: number };

  beforeAll(async () => {
    ({ app, db, storage } = await createTestApp());
    s = await seedStable(db, 'cmswins');
    // The public answer needs the stable numbers before it answers at all.
    await db.delete(stableFacts);
    await db.insert(stableFacts).values({
      horsesTotal: 1,
      stables: 1,
      countries: 1,
      winsTotal: 0,
      uaeWins: 0,
      uaeRuns: 0,
      uaePlacings: 0,
      uaePrizeAed: 0,
      franceWins: 0,
      ukWins: 0,
      europePlacings: 0,
      asOf: '2026-12-12',
    });
  });
  afterAll(() => app.close());

  it('lets the admin add a win in both languages, with the slug made by the server', async () => {
    const res = await add(s.token.admin).expect(201);
    first = res.body;
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toMatchObject({
      slug: `cmswins-public-star-test-stakes-${daysFromToday(-10).slice(0, 4)}`,
      hidden: false,
      version: 1,
      odds: '12/1',
      raceNameAr: arabic('Test Stakes'),
      horseId: s.publicHorse.id,
      trainerIds: [s.teamOne.id],
      marginEn: null,
      fieldSize: null,
      photoUrl: null,
      newsPhotoUrl: null,
    });
    expect(Number.isNaN(Date.parse(res.body.updatedAt))).toBe(false);
  });

  it('answers a repeated win with 409 win_exists and gives a second race of the same name its own link', async () => {
    const dup = await add(s.token.admin, {
      raceNameEn: 'TEST STAKES',
    }).expect(409);
    expect(dup.body.errorCode).toBe('win_exists');
    // 14 days ago is the last race day that is still news, so the next test counts this one too.
    const other = await add(s.token.admin, {
      raceDate: daysFromToday(-14),
    }).expect(201);
    expect(other.body.slug).toBe(`${first.slug}-2`);
  });

  it('tells every member about the new win but not the admin, and an edit or a hide tells nobody (R10)', async () => {
    expect(await newWinNotices(s.token.owner)).toBe(2);
    expect(await newWinNotices(s.token.one)).toBe(2);
    expect(await newWinNotices(s.token.admin)).toBe(0);
    await edit(first.id, { ...win(), expectedVersion: 1, odds: '8/1' }).expect(
      200,
    );
    await request(server())
      .delete(`${BASE}/${first.id}`)
      .set(as(s.token.admin))
      .expect(204);
    await request(server())
      .post(`${BASE}/${first.id}/restore`)
      .set(as(s.token.admin))
      .expect(204);
    expect(await newWinNotices(s.token.owner)).toBe(2);
    const rows = await db
      .select({ id: notifications.id })
      .from(notifications)
      .where(
        and(
          eq(notifications.winId, first.id),
          eq(notifications.profileId, s.accounts.owner.id),
          eq(notifications.kind, 'newWin'),
        ),
      );
    expect(rows.length).toBe(1);
  });

  it('keeps every route for the system admin only: 401 signed out, 403 for an owner and a trainer', async () => {
    const id = first.id;
    const routes: [string, string, object?][] = [
      ['get', BASE],
      ['post', BASE, win()],
      ['patch', `${BASE}/${id}`, { ...win(), expectedVersion: 1 }],
      ['delete', `${BASE}/${id}`],
      ['post', `${BASE}/${id}/restore`],
      [
        'post',
        `${BASE}/${id}/photo/upload`,
        { contentType: 'image/png', bytes: 5 },
      ],
      ['put', `${BASE}/${id}/photo`, { key: 'x' }],
      ['delete', `${BASE}/${id}/photo`],
      [
        'post',
        `${BASE}/${id}/news-photo/upload`,
        { contentType: 'image/png', bytes: 5 },
      ],
      ['put', `${BASE}/${id}/news-photo`, { key: 'x' }],
      ['delete', `${BASE}/${id}/news-photo`],
    ];
    const call = (
      method: string,
      path: string,
      body?: object,
      token?: string,
    ) => {
      const test = (
        request(server()) as unknown as Record<
          string,
          (p: string) => request.Test
        >
      )[method]!(path);
      return (token ? test.set(as(token)) : test).send(body);
    };
    for (const [method, path, body] of routes) {
      await call(method, path, body).expect(401);
      await call(method, path, body, s.token.owner).expect(403);
      await call(method, path, body, s.token.one).expect(403);
    }
    const stored = await db.select().from(wins).where(eq(wins.id, id));
    expect(stored[0]!.odds).toBe('8/1');
  });

  it('refuses a bad win with 400 and saves nothing (R15, R16, V13)', async () => {
    const before = (await list().expect(200)).body.total;
    for (const change of [
      { raceDate: '1999-12-31' },
      { odds: 'x'.repeat(21) },
      { slug: 'made-up' },
      { reportEn: null },
    ]) {
      await add(s.token.admin, change).expect(400);
    }
    expect((await list().expect(200)).body.total).toBe(before);
  });

  it('answers reference_not_found for an unknown, hidden or made-up horse or trainer', async () => {
    const missing = '00000000-0000-4000-8000-000000000000';
    for (const change of [{ horseId: missing }, { trainerIds: [missing] }]) {
      const res = await add(s.token.admin, change).expect(400);
      expect(res.body.errorCode).toBe('reference_not_found');
    }
  });

  it('lists every win, hidden ones too, newest first, never cached', async () => {
    const hidden = await add(s.token.admin, {
      raceNameEn: 'Hidden Stakes',
      raceDate: daysFromToday(-30),
    }).expect(201);
    await request(server())
      .delete(`${BASE}/${hidden.body.id}`)
      .set(as(s.token.admin))
      .expect(204);
    const res = await list().expect(200);
    expect(res.headers['cache-control']).toBe('no-store');
    const mine = res.body.items.filter((w: { slug: string }) =>
      w.slug.startsWith('cmswins-'),
    );
    expect(mine.map((w: { raceDate: string }) => w.raceDate)).toEqual(
      [...mine.map((w: { raceDate: string }) => w.raceDate)].sort().reverse(),
    );
    expect(
      mine.find((w: { id: string }) => w.id === hidden.body.id),
    ).toMatchObject({
      hidden: true,
    });
    expect(res.body.total).toBeGreaterThanOrEqual(mine.length);
  });

  describe('editing', () => {
    it('saves the whole item, bumps the version, keeps the slug and records only the field names', async () => {
      const item = await read(first.id);
      const res = await edit(
        first.id,
        bodyOf(item, {
          raceNameEn: 'Renamed Stakes',
          marginEn: '2.57 lengths',
          fieldSize: 12,
        }),
      ).expect(200);
      expect(res.body).toMatchObject({
        slug: first.slug,
        raceNameEn: 'Renamed Stakes',
        marginEn: '2.57 lengths',
        marginAr: arabic('2.57 lengths'),
        raceNameAr: arabic('Renamed Stakes'),
        fieldSize: 12,
        version: item.version + 1,
      });
      const last = (await audit(first.id)).at(-1)!;
      expect(last.action).toBe('update');
      expect(last.details).toEqual({
        fields: [
          'raceNameEn',
          'marginEn',
          'fieldSize',
          'raceNameAr',
          'marginAr',
        ],
      });
      expect(JSON.stringify(await audit(first.id))).not.toContain('Renamed');
    });

    it('answers 409 version_conflict for a stale version and saves nothing', async () => {
      const item = await read(first.id);
      const res = await edit(
        first.id,
        bodyOf(item, { expectedVersion: item.version - 1, odds: '99/1' }),
      ).expect(409);
      expect(res.body.errorCode).toBe('version_conflict');
      expect((await read(first.id)).odds).not.toBe('99/1');
    });

    it('changes nothing, and writes nothing, when the saved item is sent back as it is', async () => {
      const item = await read(first.id);
      const before = (await audit(first.id)).length;
      const res = await edit(first.id, bodyOf(item)).expect(200);
      expect(res.body.version).toBe(item.version);
      expect((await audit(first.id)).length).toBe(before);
    });

    it('moves the trainers, clears a box with null and refuses another trainer next to a team trainer', async () => {
      const item = await read(first.id);
      const res = await edit(
        first.id,
        bodyOf(item, { trainerIds: [s.teamTwo.id, s.teamOne.id], odds: null }),
      ).expect(200);
      // The UAE trainer comes before the UK one, whatever the order sent.
      expect(res.body.trainerIds).toEqual([s.teamOne.id, s.teamTwo.id]);
      expect(res.body.odds).toBeNull();
      await edit(
        first.id,
        bodyOf(res.body, { otherTrainerEn: 'Peter Crate' }),
      ).expect(400);
    });

    it('never empties the report of a win that has one, but saves a win that never had one', async () => {
      const item = await read(first.id);
      await edit(first.id, bodyOf(item, { reportEn: null })).expect(400);
      await db
        .update(wins)
        .set({ reportEn: null, reportAr: null })
        .where(eq(wins.id, first.id));
      const bare = await read(first.id);
      await edit(
        first.id,
        bodyOf(bare, { raceNameEn: 'Report Stakes' }),
      ).expect(200);
    });

    it('answers 404 for an unknown or non-UUID id', async () => {
      const body = bodyOf(await read(first.id));
      await edit('00000000-0000-4000-8000-000000000000', body).expect(404);
      await edit('not-a-uuid', body).expect(404);
    });
  });

  describe('hiding and bringing back', () => {
    it('hides a win from the public and brings it back, twice over without harm', async () => {
      const made = await add(s.token.admin, {
        raceNameEn: 'Gone Stakes',
        raceDate: daysFromToday(-50),
      }).expect(201);
      const { id, slug } = made.body;
      await request(server())
        .delete(`${BASE}/${id}`)
        .set(as(s.token.admin))
        .expect(204);
      await request(server())
        .delete(`${BASE}/${id}`)
        .set(as(s.token.admin))
        .expect(204);
      expect(await publicSlugs()).not.toContain(slug);
      await request(server())
        .post(`${BASE}/${id}/restore`)
        .set(as(s.token.admin))
        .expect(204);
      await request(server())
        .post(`${BASE}/${id}/restore`)
        .set(as(s.token.admin))
        .expect(204);
      expect(await publicSlugs()).toContain(slug);
      expect((await audit(id)).map((line) => line.action)).toEqual([
        'create',
        'hide',
        'restore',
      ]);
    });

    it('hides a win from every member notification too', async () => {
      const made = await add(s.token.admin, {
        raceNameEn: 'Quiet Stakes',
        raceDate: daysFromToday(-3),
      }).expect(201);
      const toldAbout = async () =>
        (
          await request(server()).get('/notifications').set(as(s.token.owner))
        ).body.items.map(
          (n: { win: { slug: string } | null }) => n.win?.slug,
        ) as string[];
      expect(await toldAbout()).toContain(made.body.slug);
      await request(server())
        .delete(`${BASE}/${made.body.id}`)
        .set(as(s.token.admin))
        .expect(204);
      expect(await toldAbout()).not.toContain(made.body.slug);
    });

    it('refuses to bring back a win whose horse is hidden (409 horse_hidden), and 404 for an unknown win', async () => {
      const [horse] = await db
        .insert(contentHorses)
        .values({ slug: 'cmswins-lonely', name: 'Cmswins Lonely' })
        .returning();
      const made = await add(s.token.admin, {
        horseId: horse!.id,
        raceNameEn: 'Lonely Stakes',
        raceDate: daysFromToday(-70),
      }).expect(201);
      await request(server())
        .delete(`${BASE}/${made.body.id}`)
        .set(as(s.token.admin))
        .expect(204);
      await db
        .update(contentHorses)
        .set({ deletedAt: new Date() })
        .where(eq(contentHorses.id, horse!.id));
      const res = await request(server())
        .post(`${BASE}/${made.body.id}/restore`)
        .set(as(s.token.admin))
        .expect(409);
      expect(res.body.errorCode).toBe('horse_hidden');
      await request(server())
        .delete(`${BASE}/00000000-0000-4000-8000-000000000000`)
        .set(as(s.token.admin))
        .expect(404);
      await request(server())
        .post(`${BASE}/nope/restore`)
        .set(as(s.token.admin))
        .expect(404);
    });
  });

  it('saves and shows a win of more than 14 days ago but tells nobody, even after its day is corrected (R40)', async () => {
    const made = await add(s.token.admin, {
      raceNameEn: 'Past Stakes',
      raceDate: daysFromToday(-15),
    }).expect(201);
    expect(await publicSlugs()).toContain(made.body.slug);
    await edit(
      made.body.id,
      bodyOf(made.body, { raceDate: daysFromToday(-1) }),
    ).expect(200);
    const told = await db
      .select({ id: notifications.id })
      .from(notifications)
      .where(eq(notifications.winId, made.body.id));
    expect(told).toEqual([]);
  });

  describe('photos', () => {
    let id: string;
    beforeAll(async () => {
      const made = await add(s.token.admin, {
        raceNameEn: 'Photo Stakes',
        raceDate: daysFromToday(-80),
      }).expect(201);
      id = made.body.id;
    });
    const describePhotos = async () =>
      edit(
        id,
        bodyOf(await read(id), {
          photoAltEn: 'The horse after the line',
          newsPhotoAltEn: 'The horse in the winner enclosure',
          photoFocusX: 40,
        }),
      ).expect(200);

    it('gives a link inside the win folder, and refuses a photo before its description exists (409 alt_required)', async () => {
      const key = await upload(`${BASE}/${id}/photo/upload`);
      expect(key.startsWith(`content/wins/${id}/`)).toBe(true);
      const res = await request(server())
        .put(`${BASE}/${id}/photo`)
        .set(as(s.token.admin))
        .send({ key })
        .expect(409);
      expect(res.body.errorCode).toBe('alt_required');
    });

    it('keeps the photo and the second photo once they are described, and shows signed links', async () => {
      await describePhotos();
      const key = await upload(`${BASE}/${id}/photo/upload`);
      const saved = await request(server())
        .put(`${BASE}/${id}/photo`)
        .set(as(s.token.admin))
        .send({ key })
        .expect(200);
      expect(saved.body.photoUrl).toBe(`https://storage.test/${key}?view`);
      expect(saved.body.newsPhotoUrl).toBeNull();
      const newsKey = await upload(`${BASE}/${id}/news-photo/upload`);
      expect(newsKey.startsWith(`content/wins-news/${id}/`)).toBe(true);
      const news = await request(server())
        .put(`${BASE}/${id}/news-photo`)
        .set(as(s.token.admin))
        .send({ key: newsKey })
        .expect(200);
      expect(news.body.newsPhotoUrl).toBe(
        `https://storage.test/${newsKey}?view`,
      );
      expect(news.body.photoUrl).toBe(`https://storage.test/${key}?view`);
      const fields = (await audit(id)).map((line) => line.details);
      expect(fields).toContainEqual({ fields: ['photo'] });
      expect(fields).toContainEqual({ fields: ['newsPhoto'] });
    });

    it('refuses a key of another win or folder, a file that never arrived and a wrong file type', async () => {
      const other = (
        await add(s.token.admin, {
          raceNameEn: 'Other Stakes',
          raceDate: daysFromToday(-90),
        }).expect(201)
      ).body.id as string;
      const otherKey = await upload(`${BASE}/${other}/photo/upload`);
      const put = (key: string, path = 'photo') =>
        request(server())
          .put(`${BASE}/${id}/${path}`)
          .set(as(s.token.admin))
          .send({ key });
      await put(otherKey).expect(400);
      const newsKey = await upload(`${BASE}/${id}/news-photo/upload`);
      await put(newsKey).expect(400);
      const key = await upload(`${BASE}/${id}/photo/upload`);
      await put(key, 'news-photo').expect(400);
      storage.files.delete(key);
      await put(key).expect(400);
      const bad = await upload(`${BASE}/${id}/photo/upload`);
      storage.files.set(bad, {
        bytes: 2000,
        contentType: 'image/png',
        firstBytes: Uint8Array.from([1, 2, 3, 4]),
      });
      await put(bad).expect(400);
      await request(server())
        .post(`${BASE}/${id}/photo/upload`)
        .set(as(s.token.admin))
        .send({ contentType: 'image/svg+xml', bytes: 10 })
        .expect(400);
    });

    it('takes a photo away (also when there is none) and keeps its description', async () => {
      for (const path of ['photo', 'news-photo']) {
        await request(server())
          .delete(`${BASE}/${id}/${path}`)
          .set(as(s.token.admin))
          .expect(204);
        await request(server())
          .delete(`${BASE}/${id}/${path}`)
          .set(as(s.token.admin))
          .expect(204);
      }
      const [row] = await db.select().from(wins).where(eq(wins.id, id));
      expect(row).toMatchObject({
        photoKey: null,
        newsPhotoKey: null,
        photoAltEn: 'The horse after the line',
      });
    });

    it('stops the description being cleared while a photo is there', async () => {
      const key = await upload(`${BASE}/${id}/photo/upload`);
      await request(server())
        .put(`${BASE}/${id}/photo`)
        .set(as(s.token.admin))
        .send({ key })
        .expect(200);
      await edit(id, bodyOf(await read(id), { photoAltEn: null })).expect(400);
    });
  });

  describe('the last layer, the database (V03, V14)', () => {
    const insert = (fields: Partial<typeof wins.$inferInsert>) =>
      db.insert(wins).values({
        slug: `cmswins-direct-${Math.random().toString(36).slice(2, 8)}`,
        horseId: s.publicHorse.id,
        raceDate: daysFromToday(-5),
        country: 'uae',
        raceNameEn: 'Direct',
        raceNameAr: 'مباشر',
        racecourseEn: 'Meydan',
        racecourseAr: 'ميدان',
        categoryEn: 'Group',
        categoryAr: 'فئة',
        ...fields,
      });

    it('refuses odds, a date, a prize, a distance and a padded word the API would have refused', async () => {
      for (const fields of [
        { odds: 'x'.repeat(21) },
        { odds: ' 5/1' },
        { raceDate: '1899-12-31' },
        { prizeAed: -1 },
        { prizeAed: 2_000_000_001 },
        { distanceEn: 'x'.repeat(41), distanceAr: 'x' },
        { jockeyEn: 'x'.repeat(81), jockeyAr: 'x' },
        { raceNameEn: ' padded ' },
        { reportEn: 'Won. ', reportAr: 'فاز' },
      ])
        await expect(insert(fields), JSON.stringify(fields)).rejects.toThrow();
    });

    it('refuses the same horse, day and race name twice while shown, and allows it once one is hidden', async () => {
      await insert({ raceNameEn: 'Twice' });
      await expect(insert({ raceNameEn: 'TWICE' })).rejects.toThrow();
      await db
        .update(wins)
        .set({ deletedAt: new Date() })
        .where(
          and(
            eq(wins.raceNameEn, 'Twice'),
            inArray(wins.horseId, [s.publicHorse.id]),
          ),
        );
      await insert({ raceNameEn: 'Twice' });
    });
  });

  it('limits writing to 20 a minute per account (V22)', async () => {
    // A second server has its own counters; a wrong body still counts, because the limit is checked before the body is read.
    const other = await createTestApp();
    try {
      const statuses: number[] = [];
      for (let i = 0; i < 25; i += 1)
        statuses.push(
          (
            await request(other.app.getHttpServer())
              .post(BASE)
              .set(as(s.token.admin))
              .send({})
          ).status,
        );
      expect(statuses[0]).toBe(400);
      expect(statuses.slice(0, 20)).not.toContain(429);
      expect(statuses.slice(20)).toContain(429);
    } finally {
      await other.app.close();
    }
  });
});
