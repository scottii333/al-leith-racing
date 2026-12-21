import type { INestApplication } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { auditLog, wins } from '../src/database/schema/index.js';
import { daysFromToday } from './support/dates.js';
import type { FakeTranslator } from './support/fake-translator.js';
import { seedStable } from './support/seed.js';
import { as, createTestApp } from './support/test-app.js';

const BASE = '/admin/content/wins';

// Its own server, so the 20-a-minute limit of the other wins file is not shared (decision 0105).
describe('Content wins, the server writes the Arabic (e2e, decision 0105)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let translator: FakeTranslator;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();

  // What the fake translator writes: every Latin letter becomes an Arabic one.
  const arabic = (text: string) => text.replace(/[A-Za-z]/g, 'ب');
  const win = (fields: Record<string, unknown> = {}) => ({
    horseId: s.publicHorse.id,
    trainerIds: [],
    raceDate: daysFromToday(-10),
    country: 'uae',
    raceNameEn: 'Words Stakes',
    racecourseEn: 'Meydan',
    categoryEn: 'Group 3 · UAE',
    reportEn: 'Won easily.',
    ...fields,
  });
  const add = (fields?: Record<string, unknown>) =>
    request(server()).post(BASE).set(as(s.token.admin)).send(win(fields));
  const edit = (id: string, fields: Record<string, unknown>) =>
    request(server())
      .patch(`${BASE}/${id}`)
      .set(as(s.token.admin))
      .send(fields);
  const read = async (id: string) =>
    (
      (await request(server()).get(BASE).set(as(s.token.admin)).expect(200))
        .body.items as { id: string }[]
    ).find((w) => w.id === id) as Record<string, unknown>;
  const total = async () =>
    (await request(server()).get(BASE).set(as(s.token.admin)).expect(200)).body
      .total as number;
  // What the app sends back: the English keys of an item, plus the version it saw.
  const bodyOf = (item: Record<string, unknown>, change = {}) => ({
    ...Object.fromEntries(
      Object.entries(item).filter(
        ([key]) =>
          !/Ar$/.test(key) &&
          ![
            'id',
            'slug',
            'hidden',
            'version',
            'updatedAt',
            'photoUrl',
            'newsPhotoUrl',
          ].includes(key),
      ),
    ),
    expectedVersion: item['version'],
    ...change,
  });
  const lastAudit = async (id: string) =>
    (
      await db
        .select({ details: auditLog.details })
        .from(auditLog)
        .where(and(eq(auditLog.targetTable, 'wins'), eq(auditLog.targetId, id)))
        .orderBy(auditLog.id)
    ).at(-1)!.details;

  beforeAll(async () => {
    ({ app, db, translator } = await createTestApp());
    s = await seedStable(db, 'cmswintr');
  });
  afterAll(() => app.close());

  it('stores the Arabic of every filled English box in one call, keeps paragraphs and writes null for an empty box', async () => {
    translator.calls.length = 0;
    const report = 'Won easily.\n\nSecond paragraph.';
    const res = await add({
      jockeyEn: 'Daniel Tudhope',
      photoAltEn: 'The horse after the line',
      reportEn: report,
    }).expect(201);
    expect(translator.calls.length).toBe(1);
    expect(res.body).toMatchObject({
      raceNameAr: arabic('Words Stakes'),
      racecourseAr: arabic('Meydan'),
      categoryAr: arabic('Group 3 · UAE'),
      jockeyAr: arabic('Daniel Tudhope'),
      photoAltAr: arabic('The horse after the line'),
      reportAr: arabic(report),
      marginAr: null,
      goingAr: null,
      newsPhotoAltAr: null,
    });
    expect(res.body.reportAr).toContain('\n\n');
  });

  it('refuses every Arabic key in a body (400) and saves nothing', async () => {
    const before = await total();
    for (const key of ['raceNameAr', 'reportAr', 'photoAltAr', 'jockeyAr'])
      await add({ raceNameEn: 'Sneaky Stakes', [key]: 'نص' }).expect(400);
    expect(await total()).toBe(before);
  });

  it('answers 503 translation_not_configured and saves nothing, on add and on edit', async () => {
    const made = await add({
      raceNameEn: 'Key Stakes',
      raceDate: daysFromToday(-20),
    }).expect(201);
    const before = await total();
    translator.failWith = 'not_configured';
    try {
      const added = await add({
        raceNameEn: 'No Key Stakes',
        raceDate: daysFromToday(-30),
      }).expect(503);
      expect(added.body).toMatchObject({
        statusCode: 503,
        errorCode: 'translation_not_configured',
      });
      const edited = await edit(
        made.body.id,
        bodyOf(made.body, { raceNameEn: 'No Key Renamed' }),
      ).expect(503);
      expect(edited.body.errorCode).toBe('translation_not_configured');
    } finally {
      translator.failWith = undefined;
    }
    expect(await total()).toBe(before);
    expect((await read(made.body.id))['raceNameEn']).toBe('Key Stakes');
  });

  it('answers 503 translation_failed and saves nothing when the service fails', async () => {
    const before = await total();
    translator.failWith = 'timeout';
    try {
      const res = await add({
        raceNameEn: 'Slow Stakes',
        raceDate: daysFromToday(-40),
      }).expect(503);
      expect(res.body.errorCode).toBe('translation_failed');
    } finally {
      translator.failWith = undefined;
    }
    expect(await total()).toBe(before);
  });

  it('does not translate when an edit leaves every English box as it is', async () => {
    const made = await add({
      raceNameEn: 'Same Stakes',
      raceDate: daysFromToday(-50),
    }).expect(201);
    translator.calls.length = 0;
    await edit(made.body.id, bodyOf(made.body, { odds: '7/1' })).expect(200);
    expect(translator.calls).toEqual([]);
  });

  it('translates only the box that changed, keeps the other Arabic and clears the Arabic of a cleared box', async () => {
    const made = await add({
      raceNameEn: 'Partial Stakes',
      raceDate: daysFromToday(-60),
      marginEn: 'A neck',
    }).expect(201);
    await db
      .update(wins)
      .set({ racecourseAr: 'ميدان' })
      .where(eq(wins.id, made.body.id));
    translator.calls.length = 0;
    const changed = await edit(
      made.body.id,
      bodyOf(await read(made.body.id), {
        categoryEn: 'Group 2',
        marginEn: null,
      }),
    ).expect(200);
    expect(translator.calls).toEqual([['Group 2']]);
    expect(changed.body).toMatchObject({
      categoryAr: arabic('Group 2'),
      racecourseAr: 'ميدان',
      raceNameAr: arabic('Partial Stakes'),
      marginEn: null,
      marginAr: null,
    });
    expect(await lastAudit(made.body.id)).toEqual({
      fields: ['categoryEn', 'marginEn', 'categoryAr', 'marginAr'],
    });
  });

  it('answers 409 version_conflict before any translation when the version is old', async () => {
    const made = await add({
      raceNameEn: 'Old Stakes',
      raceDate: daysFromToday(-70),
    }).expect(201);
    translator.calls.length = 0;
    const res = await edit(
      made.body.id,
      bodyOf(made.body, { raceNameEn: 'New Name', expectedVersion: 99 }),
    ).expect(409);
    expect(res.body.errorCode).toBe('version_conflict');
    expect(translator.calls).toEqual([]);
  });
});
