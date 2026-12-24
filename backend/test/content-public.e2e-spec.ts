import { readFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  auditLog,
  contentHorses,
  stableFacts,
  trainerHorses,
  trainers,
  wins,
  winTrainers,
} from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import type { FakeMediaStorage } from './support/fake-media-storage.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';

type Json = Record<string, unknown>;

const FACTS = {
  horsesTotal: 103,
  stables: 14,
  countries: 4,
  winsTotal: 29,
  uae: { wins: 16, runs: 82, placings: 19, prizeAed: 2_280_470 },
  europe: { franceWins: 8, ukWins: 5, placings: 28 },
  asOf: '2026-12-12',
};

describe('The public content and the stable numbers (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let storage: FakeMediaStorage;
  let s: Awaited<ReturnType<typeof seedStable>>;
  let win: typeof wins.$inferSelect;
  let hiddenWin: typeof wins.$inferSelect;
  let hiddenTrainer: typeof trainers.$inferSelect;
  let hiddenHorse: typeof contentHorses.$inferSelect;
  const server = () => app.getHttpServer();
  const read = () => request(server()).get('/content');
  const body = async () => (await read().expect(200)).body as Json;
  const find = (list: unknown, slug: string) =>
    (list as Json[]).find((item) => item.slug === slug);
  // A change to any row moves the tag, the way an admin's save does.
  const touchWin = (note: string) =>
    db
      .update(wins)
      .set({ reportEn: note, reportAr: note })
      .where(eq(wins.id, win.id));

  beforeAll(async () => {
    const created = await createTestApp();
    app = created.app;
    db = created.db;
    storage = created.storage as unknown as FakeMediaStorage;
    s = await seedStable(db, 'pubcontent');
    await db.delete(stableFacts);
    await db.insert(stableFacts).values({
      horsesTotal: FACTS.horsesTotal,
      stables: FACTS.stables,
      countries: FACTS.countries,
      winsTotal: FACTS.winsTotal,
      uaeWins: FACTS.uae.wins,
      uaeRuns: FACTS.uae.runs,
      uaePlacings: FACTS.uae.placings,
      uaePrizeAed: FACTS.uae.prizeAed,
      franceWins: FACTS.europe.franceWins,
      ukWins: FACTS.europe.ukWins,
      europePlacings: FACTS.europe.placings,
      asOf: FACTS.asOf,
    });
    const [hidden] = await db
      .insert(trainers)
      .values({
        slug: 'pubcontent-hidden-trainer',
        fullName: 'Hidden Trainer',
        fullNameAr: 'مدرب مخفي',
        country: 'france',
        position: 1,
        deletedAt: new Date(),
      })
      .returning();
    hiddenTrainer = hidden!;
    const [shownHorse, hiddenHorseRow] = await db
      .insert(contentHorses)
      .values([
        { slug: 'pubcontent-zeta', name: 'Pubcontent Zeta', bredIn: 'GB' },
        {
          slug: 'pubcontent-gone',
          name: 'Pubcontent Gone',
          deletedAt: new Date(),
        },
      ])
      .returning();
    hiddenHorse = hiddenHorseRow!;
    await db.insert(trainerHorses).values([
      { trainerId: s.teamOne.id, horseId: shownHorse!.id, position: 2 },
      { trainerId: s.teamOne.id, horseId: s.publicHorse.id, position: 1 },
      { trainerId: s.teamOne.id, horseId: hiddenHorse.id, position: 3 },
    ]);
    const words = {
      raceNameEn: 'Test Stakes',
      raceNameAr: 'سباق تجريبي',
      racecourseEn: 'Meydan',
      racecourseAr: 'ميدان',
      categoryEn: 'Group 3 · UAE',
      categoryAr: 'الفئة الثالثة',
      reportEn: 'Won.',
      reportAr: 'فاز.',
    };
    const [shown, gone] = await db
      .insert(wins)
      .values([
        {
          slug: 'pubcontent-win',
          horseId: s.publicHorse.id,
          raceDate: daysFromToday(-10),
          country: 'uae',
          ...words,
        },
        {
          slug: 'pubcontent-hidden-win',
          horseId: s.publicHorse.id,
          raceDate: daysFromToday(-5),
          country: 'uk',
          deletedAt: new Date(),
          ...words,
        },
      ])
      .returning();
    win = shown!;
    hiddenWin = gone!;
    await db.insert(winTrainers).values([
      { winId: win.id, trainerId: s.teamOne.id },
      { winId: win.id, trainerId: hiddenTrainer.id },
    ]);
  });
  afterAll(() => app.close());

  it('answers anyone without a sign-in, with the answer of the contract', async () => {
    const res = await read().expect(200);
    expect(res.headers['content-type']).toBe('application/json; charset=utf-8');
    expect(Object.keys(res.body as Json).sort()).toEqual([
      'asOf',
      'horses',
      'stableFacts',
      'trainers',
      'wins',
    ]);
    expect((res.body as Json).asOf).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );
    expect((res.body as Json).stableFacts).toEqual(FACTS);
  });

  it('no longer has the older public addresses for wins and trainers', async () => {
    for (const path of [
      '/wins',
      `/wins/${win.slug}`,
      '/trainers',
      '/trainers/anyone',
    ]) {
      await request(server()).get(path).expect(404);
    }
  });

  it('sends every key the app reader expects, and empty ones as null', async () => {
    // The app's bundled copy of the answer is the other half of the contract; an empty key is left out there, so the keys of all its rows are put together.
    const bundled = JSON.parse(
      readFileSync(
        `${import.meta.dirname}/../../mobile/src/lib/content/snapshot.json`,
        'utf8',
      ),
    ) as Record<string, Json[] | Json>;
    const keys = (value: unknown) => Object.keys(value as Json).sort();
    const allKeys = (list: Json[]) =>
      [...new Set(list.flatMap((item) => keys(item)))].sort();
    const res = await body();
    expect(keys(res)).toEqual(keys(bundled));
    expect(keys(find(res.trainers, s.teamOne.slug))).toEqual(
      allKeys(bundled.trainers as Json[]),
    );
    expect(keys((res.horses as Json[])[0])).toEqual(
      allKeys(bundled.horses as Json[]),
    );
    expect(keys(find(res.wins, 'pubcontent-win'))).toEqual(
      allKeys(bundled.wins as Json[]),
    );
    expect(keys(find(res.wins, 'pubcontent-win'))).toContain('odds');
    expect(keys(res.stableFacts)).toEqual(keys(bundled.stableFacts));
    expect(keys((res.stableFacts as Json).uae)).toEqual(
      keys((bundled.stableFacts as Json).uae),
    );
    expect(keys((res.stableFacts as Json).europe)).toEqual(
      keys((bundled.stableFacts as Json).europe),
    );
    expect(find(res.wins, 'pubcontent-win')).toMatchObject({
      grade: null,
      odds: null,
      goingEn: null,
      photoUrl: null,
      newsPhotoUrl: null,
      photoFocusX: null,
      otherTrainerEn: null,
    });
    expect(find(res.trainers, s.teamOne.slug)).toMatchObject({
      knownFor: null,
      bioEn: null,
      photoUrl: null,
    });
  });

  it('sends the odds of a win as written, and null when there are none', async () => {
    await db
      .update(wins)
      .set({ odds: '11/10 favourite' })
      .where(eq(wins.id, win.id));
    const res = await body();
    expect(find(res.wins, 'pubcontent-win')).toMatchObject({
      odds: '11/10 favourite',
    });
    await db.update(wins).set({ odds: null }).where(eq(wins.id, win.id));
    expect(find((await body()).wins, 'pubcontent-win')).toMatchObject({
      odds: null,
    });
  });

  it('lists trainers, horses and wins in the contract order, with their links', async () => {
    const res = await body();
    const one = find(res.trainers, s.teamOne.slug)!;
    const horses = res.horses as Json[];
    const names = horses.map((h) => String(h.name).toLowerCase());
    expect(names).toEqual([...names].sort());
    const star = find(res.horses, s.publicHorse.slug)!;
    const zeta = find(res.horses, 'pubcontent-zeta')!;
    expect(one.horseIds).toEqual([star.id, zeta.id]);
    expect(find(res.wins, 'pubcontent-win')).toMatchObject({
      horseId: s.publicHorse.id,
      trainerIds: [s.teamOne.id],
      raceDate: win.raceDate,
      raceNameAr: 'سباق تجريبي',
    });
    const dates = (res.wins as Json[]).map((w) => String(w.raceDate));
    expect(dates).toEqual([...dates].sort().reverse());
    const trainerList = res.trainers as Json[];
    const countries = trainerList.map((t) => t.country);
    expect(countries.indexOf('uae')).toBeLessThan(countries.indexOf('uk'));
  });

  it('never sends a hidden row, or a hidden trainer or horse inside another', async () => {
    const res = await body();
    expect(find(res.trainers, hiddenTrainer.slug)).toBeUndefined();
    expect(find(res.horses, hiddenHorse.slug)).toBeUndefined();
    expect(find(res.wins, hiddenWin.slug)).toBeUndefined();
    const text = JSON.stringify(res);
    expect(text).not.toContain(hiddenTrainer.id);
    expect(text).not.toContain(hiddenHorse.id);
  });

  it('holds nothing about accounts or the database bookkeeping', async () => {
    const res = await body();
    const seen = new Set<string>();
    const walk = (value: unknown) => {
      if (Array.isArray(value)) value.forEach(walk);
      else if (value && typeof value === 'object')
        for (const [key, inner] of Object.entries(value)) {
          seen.add(key);
          walk(inner);
        }
    };
    walk(res);
    for (const key of [
      'email',
      'cognitoId',
      'profileId',
      'deletedAt',
      'hidden',
      'version',
      'updatedAt',
      'createdAt',
      'photoKey',
      'newsPhotoKey',
    ])
      expect(seen.has(key)).toBe(false);
    expect(JSON.stringify(res)).not.toMatch(/@example\.com/);
  });

  it('can be kept by shared caches for a minute and carries a strong tag', async () => {
    const res = await read().expect(200);
    expect(res.headers['cache-control']).toBe(
      'public, max-age=60, stale-while-revalidate=300',
    );
    expect(res.headers.etag).toMatch(/^"[0-9a-f]{32}"$/);
    expect(res.headers.vary).toBeUndefined();
  });

  it('answers 304 with no body when the tag is the same, and 200 for another tag', async () => {
    const first = await read().expect(200);
    const tag = first.headers.etag as string;
    const same = await read().set('If-None-Match', tag).expect(304);
    expect(same.text).toBe('');
    expect(same.headers.etag).toBe(tag);
    expect(same.headers['cache-control']).toBe(first.headers['cache-control']);
    await read().set('If-None-Match', '"another"').expect(200);
    await read().set('If-None-Match', `"another", ${tag}`).expect(304);
  });

  it('gives the same links and body while nothing changed, then rebuilds when it did', async () => {
    const first = await read().expect(200);
    const second = await read().expect(200);
    expect((second.body as Json).asOf).toBe((first.body as Json).asOf);
    await touchWin('Changed.');
    const third = await read().expect(200);
    expect(third.headers.etag).not.toBe(first.headers.etag);
    expect(find((third.body as Json).wins, 'pubcontent-win')).toMatchObject({
      reportEn: 'Changed.',
    });
  });

  it('moves the tag on an edit, a hide, a restore, a new order and a new horse list', async () => {
    const tags: string[] = [];
    const tag = async () => {
      tags.push((await read().expect(200)).headers.etag as string);
    };
    await tag();
    await touchWin('Edited.');
    await tag();
    await db
      .update(wins)
      .set({ deletedAt: new Date() })
      .where(eq(wins.id, win.id));
    await tag();
    await db.update(wins).set({ deletedAt: null }).where(eq(wins.id, win.id));
    await tag();
    await db
      .update(trainers)
      .set({ position: 90 })
      .where(eq(trainers.id, s.teamOne.id));
    await tag();
    await db
      .delete(trainerHorses)
      .where(eq(trainerHorses.horseId, hiddenHorse.id));
    await tag();
    expect(new Set(tags).size).toBe(tags.length);
    await db
      .update(trainers)
      .set({ position: s.teamOne.position })
      .where(eq(trainers.id, s.teamOne.id));
  });

  it('sends a link for a photo, and null when storage cannot make one, with the rest intact', async () => {
    const key = `content/trainers/${s.teamOne.id}/0193a1f3-0000-7000-8000-000000000001.jpg`;
    await db
      .update(trainers)
      .set({ photoKey: key, photoAltEn: 'A trainer', photoAltAr: 'مدرب' })
      .where(eq(trainers.id, s.teamOne.id));
    const withLink = await body();
    expect(find(withLink.trainers, s.teamOne.slug)).toMatchObject({
      photoUrl: `https://storage.test/${key}?view`,
      photoAltEn: 'A trainer',
    });
    // The photo key itself never leaves the server, only a link.
    expect(JSON.stringify(withLink)).not.toContain('"photoKey"');

    const failing = vi
      .spyOn(storage, 'downloadLink')
      .mockRejectedValue(new Error('storage is down'));
    await touchWin('Storage is down.');
    const without = await body();
    failing.mockRestore();
    expect(find(without.trainers, s.teamOne.slug)).toMatchObject({
      photoUrl: null,
      fullName: s.teamOne.fullName,
    });
    expect(find(without.wins, 'pubcontent-win')).toBeDefined();
  });

  describe('the stable numbers', () => {
    const admin = (method: 'get' | 'put', fields?: Json) => {
      const call = request(server())[method]('/admin/content/stable-facts');
      return fields
        ? call.set(as(s.token.admin)).send(fields)
        : call.set(as(s.token.admin));
    };
    const current = async () => (await admin('get').expect(200)).body as Json;
    const change = (version: number, more: Json = {}) => ({
      ...FACTS,
      ...more,
      expectedVersion: version,
    });

    it('shows them to the admin with their version, never kept by a cache', async () => {
      const res = await admin('get').expect(200);
      expect(res.body).toMatchObject({ ...FACTS, version: 1 });
      expect(res.body.updatedAt).toMatch(/Z$/);
      expect(res.headers['cache-control']).toBe('no-store');
    });

    it('answers 401 when signed out and 403 to an owner and a trainer', async () => {
      await request(server()).get('/admin/content/stable-facts').expect(401);
      await request(server())
        .put('/admin/content/stable-facts')
        .send(change(1))
        .expect(401);
      for (const token of [s.token.owner, s.token.one]) {
        await request(server())
          .get('/admin/content/stable-facts')
          .set(as(token))
          .expect(403);
        await request(server())
          .put('/admin/content/stable-facts')
          .set(as(token))
          .send(change(1, { stables: 15 }))
          .expect(403);
      }
      expect((await current()).stables).toBe(14);
    });

    it('saves new figures, moves the version, shows them in the public answer and moves its tag', async () => {
      const before = (await read().expect(200)).headers.etag as string;
      const res = await admin(
        'put',
        change(1, { stables: 15, uae: { ...FACTS.uae, wins: 17 } }),
      ).expect(200);
      expect(res.body).toMatchObject({
        stables: 15,
        uae: { wins: 17, runs: 82 },
        version: 2,
      });
      expect(res.headers['cache-control']).toBe('no-store');
      const after = await read().expect(200);
      expect(after.headers.etag).not.toBe(before);
      expect((after.body as Json).stableFacts).toMatchObject({
        stables: 15,
        uae: { wins: 17 },
      });
    });

    it('writes one record line with the names of the figures that changed and none of their values', async () => {
      const [row] = await db.select().from(stableFacts);
      const lines = await db
        .select()
        .from(auditLog)
        .where(eq(auditLog.targetId, row!.id));
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatchObject({
        action: 'update',
        targetTable: 'stable_facts',
        actorId: s.accounts.admin.id,
      });
      expect(lines[0]!.details).toEqual({ fields: ['stables', 'uae.wins'] });
    });

    it('answers 409 version_conflict for an older version and saves nothing', async () => {
      const res = await admin('put', change(1, { stables: 99 })).expect(409);
      expect(res.body).toMatchObject({
        errorCode: 'version_conflict',
        statusCode: 409,
      });
      expect((await current()).stables).toBe(15);
    });

    it('keeps the version and the record when the same numbers are sent again', async () => {
      const now = await current();
      const res = await admin(
        'put',
        change(now.version as number, {
          stables: 15,
          uae: { ...FACTS.uae, wins: 17 },
        }),
      ).expect(200);
      expect(res.body.version).toBe(now.version);
      const [row] = await db.select().from(stableFacts);
      expect(
        await db.select().from(auditLog).where(eq(auditLog.targetId, row!.id)),
      ).toHaveLength(1);
    });

    it('refuses an extra key, a figure out of its limit, a future date and a missing version', async () => {
      const version = (await current()).version as number;
      for (const bad of [
        change(version, { version: 9 }),
        change(version, { hidden: true }),
        change(version, { stables: 1000 }),
        change(version, { uae: { ...FACTS.uae, runs: 100_000 } }),
        change(version, { asOf: '2999-01-01' }),
        { ...FACTS },
      ])
        await admin('put', bad as Json).expect(400);
      expect((await current()).version).toBe(version);
    });

    it('answers 404 when the numbers were never set up, and the public answer says 503 content_not_ready', async () => {
      const [row] = await db.select().from(stableFacts);
      await db.delete(stableFacts);
      await admin('get').expect(404);
      await admin('put', change(1)).expect(404);
      const notReady = await read().expect(503);
      expect(notReady.body).toMatchObject({ errorCode: 'content_not_ready' });
      expect(notReady.headers['cache-control']).toBe('no-store');
      await db.insert(stableFacts).values(row!);
      await read().expect(200);
    });
  });

  it('limits a visitor to 60 asks a minute, with 429 above', async () => {
    let allowed = 0;
    let refused = 0;
    for (let i = 0; i < 70; i++) {
      const res = await read();
      if (res.status === 429) {
        refused++;
        expect(res.headers['cache-control']).toBe('no-store');
      } else allowed++;
    }
    expect(refused).toBeGreaterThan(0);
    expect(allowed).toBeLessThanOrEqual(60);
  });
});
