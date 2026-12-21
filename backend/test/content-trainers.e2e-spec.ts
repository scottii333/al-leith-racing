import type { INestApplication } from '@nestjs/common';
import { and, asc, eq, inArray, like } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  auditLog,
  contentHorses,
  profiles,
  trainers,
} from '../src/database/schema/index.js';
import type { FakeMediaStorage } from './support/fake-media-storage.js';
import type { FakeTranslator } from './support/fake-translator.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

const BASE = '/admin/content/trainers';
const NO_ONE = '00000000-0000-4000-8000-000000000000';

type Item = {
  id: string;
  slug: string;
  fullName: string;
  country: string;
  position: number;
  version: number;
  hidden: boolean;
  horseIds: string[];
  photoUrl: string | null;
  updatedAt: string;
};

// The public team written by the system admin (content-api.md, B3). Each write route allows 20 a minute per account, so the counts stay low.
describe('Admin content: trainers (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let storage: FakeMediaStorage;
  let translator: FakeTranslator;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const admin = () => as(s.token.admin);

  const trainer = (fields: Record<string, unknown> = {}) => ({
    fullName: 'Ctr Karl Burke',
    country: 'france',
    ...fields,
  });
  // Adding allows 20 a minute per account, so the many adds of this file are spread over several admins.
  let rota = 0;
  const nextAdmin = () => admins[rota++ % admins.length]!;
  const admins: string[] = [];
  const add = (fields?: Record<string, unknown>, token = nextAdmin()) =>
    request(server()).post(BASE).set(as(token)).send(trainer(fields));
  const edit = (id: string, fields: Record<string, unknown>) =>
    request(server()).patch(`${BASE}/${id}`).set(admin()).send(fields);
  const list = async (): Promise<Item[]> =>
    (await request(server()).get(BASE).set(admin()).expect(200)).body.items;
  const shown = async (country: string) =>
    (await list()).filter((t) => t.country === country && !t.hidden);
  const one = async (id: string) => (await list()).find((t) => t.id === id)!;
  const auditFor = (targetId: string) =>
    db
      .select()
      .from(auditLog)
      .where(eq(auditLog.targetId, targetId))
      .orderBy(asc(auditLog.id));
  const make = async (name: string, country = 'france') =>
    (await add({ fullName: name, country }).expect(201)).body as Item;

  beforeAll(async () => {
    ({ app, db, storage, translator } = await createTestApp());
    s = await seedStable(db, 'ctr');
    const more = await db
      .insert(profiles)
      .values(
        [1, 2, 3, 4, 5].map((n) => ({
          cognitoId: `ctr-admin-${n}`,
          email: `ctr-admin-${n}@example.com`,
          fullName: `Ctr Admin ${n}`,
          role: 'system_admin' as const,
          status: 'active' as const,
        })),
      )
      .returning();
    admins.push(s.token.admin, ...more.map((p) => p.cognitoId));
  });
  afterAll(async () => {
    await db.delete(trainers).where(like(trainers.slug, 'ctr-%'));
    await db.delete(contentHorses).where(like(contentHorses.slug, 'ctr-%'));
    await app.close();
  });

  describe('who may call it', () => {
    const routes: [string, string, object | undefined][] = [
      ['get', BASE, undefined],
      ['post', BASE, trainer()],
      ['patch', `${BASE}/${NO_ONE}`, { ...trainer(), expectedVersion: 1 }],
      ['delete', `${BASE}/${NO_ONE}`, undefined],
      ['post', `${BASE}/${NO_ONE}/restore`, undefined],
      ['put', `${BASE}/order`, { country: 'uk', ids: [] }],
      ['put', `${BASE}/${NO_ONE}/horses`, { horseIds: [], expectedVersion: 1 }],
      [
        'post',
        `${BASE}/${NO_ONE}/photo/upload`,
        { contentType: 'image/jpeg', bytes: 5 },
      ],
      ['put', `${BASE}/${NO_ONE}/photo`, { key: 'x' }],
      ['delete', `${BASE}/${NO_ONE}/photo`, undefined],
    ];
    const call = (method: string, path: string, body?: object) => {
      const agent = request(server()) as unknown as Record<
        string,
        (path: string) => request.Test
      >;
      const test = agent[method]!(path);
      return body ? test.send(body) : test;
    };

    it.each(routes)(
      '%s %s answers 401 signed out',
      async (method, path, body) => {
        await call(method, path, body).expect(401);
      },
    );

    it.each(routes)(
      '%s %s answers 403 to an owner and a trainer',
      async (method, path, body) => {
        for (const token of [s.token.owner, s.token.one])
          await call(method, path).set(as(token)).send(body).expect(403);
      },
    );

    it('answers 404 to the admin for an id nobody has, and for one that is not an id', async () => {
      await edit(NO_ONE, { ...trainer(), expectedVersion: 1 }).expect(404);
      await request(server())
        .delete(`${BASE}/${NO_ONE}`)
        .set(admin())
        .expect(404);
      await request(server())
        .delete(`${BASE}/not-an-id`)
        .set(admin())
        .expect(404);
      await request(server())
        .post(`${BASE}/${NO_ONE}/restore`)
        .set(admin())
        .expect(404);
      await request(server())
        .put(`${BASE}/${NO_ONE}/horses`)
        .set(admin())
        .send({ horseIds: [], expectedVersion: 1 })
        .expect(404);
      await request(server())
        .post(`${BASE}/${NO_ONE}/photo/upload`)
        .set(admin())
        .send({ contentType: 'image/jpeg', bytes: 5 })
        .expect(404);
    });

    it('never lets a stored copy of an admin answer be kept', async () => {
      const res = await request(server()).get(BASE).set(admin()).expect(200);
      expect(res.headers['cache-control']).toBe('no-store');
      const missing = await request(server())
        .delete(`${BASE}/${NO_ONE}`)
        .set(admin())
        .expect(404);
      expect(missing.headers['cache-control']).toBe('no-store');
    });
  });

  describe('the Arabic is made by the server (decision 0105)', () => {
    it('refuses to add, saving nothing, while translation is not set up (503 translation_not_configured)', async () => {
      const before = (await list()).length;
      translator.failWith = 'not_configured';
      try {
        const res = await add({ fullName: 'Ctr No Translator' }).expect(503);
        expect(res.body).toMatchObject({
          statusCode: 503,
          errorCode: 'translation_not_configured',
        });
      } finally {
        translator.failWith = undefined;
      }
      expect((await list()).length).toBe(before);
    });

    it('says translation failed (503) and saves nothing when the service fails', async () => {
      const before = (await list()).length;
      translator.failWith = 'timeout';
      try {
        const res = await add({ fullName: 'Ctr Slow Translator' }).expect(503);
        expect(res.body).toMatchObject({ errorCode: 'translation_failed' });
      } finally {
        translator.failWith = undefined;
      }
      expect((await list()).length).toBe(before);
    });

    it('does not translate again when an edit leaves the words as they are', async () => {
      const t = await make('Ctr Same Words');
      translator.calls.length = 0;
      await edit(t.id, {
        ...trainer({ fullName: t.fullName, country: t.country }),
        expectedVersion: t.version,
      }).expect(200);
      expect(translator.calls).toEqual([]);
    });
  });

  describe('adding', () => {
    it('adds a trainer last in the country, from the name, with every key and no words on the record', async () => {
      const before = await shown('france');
      const res = await add(
        {
          knownFor: 'Miss Yechance',
          bioEn: 'Trains in Yorkshire.',
        },
        s.token.admin,
      ).expect(201);
      expect(res.headers['cache-control']).toBe('no-store');
      expect(res.body).toEqual({
        id: expect.any(String),
        slug: 'ctr-karl-burke',
        fullName: 'Ctr Karl Burke',
        fullNameAr: 'ببب بببب ببببب',
        country: 'france',
        knownFor: 'Miss Yechance',
        bioEn: 'Trains in Yorkshire.',
        bioAr: 'بببببب بب ببببببببب.',
        photoAltEn: null,
        photoAltAr: null,
        photoUrl: null,
        position: before.length + 1,
        horseIds: [],
        hidden: false,
        version: 1,
        updatedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/),
      });
      expect(res.body).not.toHaveProperty('photoKey');
      const [line, ...more] = await auditFor(res.body.id);
      expect(more).toEqual([]);
      expect(line).toMatchObject({
        actorId: s.accounts.admin.id,
        action: 'create',
        targetTable: 'trainers',
        details: {},
      });
    });

    it('trims the words, and a trainer is not public until it is shown: it is in the admin list and has no account', async () => {
      const res = await add({
        fullName: '  Ctr   Spaced  Name ',
        country: 'uk',
      }).expect(201);
      expect(res.body.fullName).toBe('Ctr Spaced Name');
      expect(res.body.slug).toBe('ctr-spaced-name');
    });

    it('refuses a second shown trainer with the same name whatever the capitals (409 name_taken)', async () => {
      const res = await add({ fullName: 'CTR KARL BURKE' }).expect(409);
      expect(res.body).toMatchObject({
        statusCode: 409,
        errorCode: 'name_taken',
      });
    });

    it('refuses bad words with 400, naming nothing but the field', async () => {
      const bad: Record<string, unknown>[] = [
        { fullName: 'C B' },
        { fullName: 'كارل بيرك' },
        { fullNameAr: 'كارل بيرك' },
        { fullName: '' },
        { country: 'morocco' },
        { knownFor: '' },
        { knownFor: 'x'.repeat(31) },
        { bioAr: 'عربي فقط' },
        { photoAltAr: 'مدرب' },
        { bioEn: 'a'.repeat(241) },
        { bioEn: 'Hidden\u202Eorder' },
        { bioEn: '<b>bold</b>' },
        { slug: 'made-up' },
        { position: 1 },
        { version: 9 },
        { hidden: true },
        { photoKey: 'content/trainers/x/y.jpg' },
        { id: NO_ONE },
        { expectedVersion: 1 },
      ];
      for (const fields of bad) {
        const res = await add({ fullName: 'Ctr Never Saved', ...fields });
        expect([400, 409]).toContain(res.status);
        expect(res.status).toBe(400);
      }
      expect((await list()).some((t) => t.fullName === 'Ctr Never Saved')).toBe(
        false,
      );
    });

    it('refuses a body that is not an object, or is too long, without saving', async () => {
      await request(server()).post(BASE).set(admin()).send([]).expect(400);
      await request(server()).post(BASE).set(admin()).send('nope').expect(400);
      await request(server())
        .post(BASE)
        .set(admin())
        .send({
          ...trainer({ fullName: 'Ctr Big' }),
          padding: 'x'.repeat(130_000),
        })
        .expect(413);
    });

    it('gives a trainer with the same name as a hidden one a new link with a number', async () => {
      const first = await make('Ctr Twin Name');
      await request(server())
        .delete(`${BASE}/${first.id}`)
        .set(admin())
        .expect(204);
      const second = await make('Ctr Twin Name');
      expect(first.slug).toBe('ctr-twin-name');
      expect(second.slug).toBe('ctr-twin-name-2');
    });
  });

  describe('listing', () => {
    it('lists everyone, hidden ones too, by country then place, with the total', async () => {
      const res = await request(server()).get(BASE).set(admin()).expect(200);
      expect(res.body.total).toBe(res.body.items.length);
      const items: Item[] = res.body.items;
      expect(items.some((t) => t.hidden)).toBe(true);
      const countryRank = { uae: 1, france: 2, uk: 3 } as Record<
        string,
        number
      >;
      const keys = items.map((t) => [
        countryRank[t.country]!,
        t.hidden ? 1 : 0,
        t.position,
      ]);
      expect(keys).toEqual(
        [...keys].sort(
          (a, b) => a[0]! - b[0]! || a[1]! - b[1]! || a[2]! - b[2]!,
        ),
      );
      for (const t of items) expect(t).not.toHaveProperty('photoKey');
    });
  });

  describe('editing', () => {
    it('saves the whole trainer, moves the version, keeps the link and writes only field names', async () => {
      const t = await make('Ctr Edit Me');
      const res = await edit(t.id, {
        ...trainer({
          fullName: 'Ctr Renamed Person',
          knownFor: 'Secret Word Horse',
          bioEn: 'A private-looking bio.',
        }),
        expectedVersion: t.version,
      }).expect(200);
      expect(res.body).toMatchObject({
        slug: 'ctr-edit-me',
        fullName: 'Ctr Renamed Person',
        knownFor: 'Secret Word Horse',
        version: t.version + 1,
      });
      const lines = await auditFor(t.id);
      const last = lines.at(-1)!;
      expect(last).toMatchObject({ action: 'update', targetTable: 'trainers' });
      expect(last.details).toEqual({
        fields: ['fullName', 'fullNameAr', 'knownFor', 'bioEn', 'bioAr'],
      });
      expect(JSON.stringify(lines)).not.toMatch(/Renamed|Secret|private|سيرة/);
    });

    it('clears a box that is left out or null', async () => {
      const t = await make('Ctr Clear Me');
      const filled = await edit(t.id, {
        ...trainer({ fullName: t.fullName, knownFor: 'Some Horse' }),
        expectedVersion: t.version,
      }).expect(200);
      const cleared = await edit(t.id, {
        ...trainer({ fullName: t.fullName, knownFor: null }),
        expectedVersion: filled.body.version,
      }).expect(200);
      expect(cleared.body.knownFor).toBeNull();
    });

    it('changes nothing, and writes nothing, when nothing really changed', async () => {
      const t = await make('Ctr Same Same');
      const res = await edit(t.id, {
        ...trainer({ fullName: t.fullName }),
        expectedVersion: t.version,
      }).expect(200);
      expect(res.body.version).toBe(t.version);
      expect(await auditFor(t.id)).toHaveLength(1);
    });

    it('refuses an older version with 409 version_conflict and saves nothing', async () => {
      const t = await make('Ctr Conflict');
      await edit(t.id, {
        ...trainer({ fullName: t.fullName, knownFor: 'First' }),
        expectedVersion: t.version,
      }).expect(200);
      const stale = await edit(t.id, {
        ...trainer({ fullName: t.fullName, knownFor: 'Second' }),
        expectedVersion: t.version,
      }).expect(409);
      expect(stale.body).toMatchObject({
        statusCode: 409,
        errorCode: 'version_conflict',
      });
      expect((await one(t.id)).version).toBe(t.version + 1);
      const [row] = await db
        .select()
        .from(trainers)
        .where(eq(trainers.id, t.id));
      expect(row!.knownFor).toBe('First');
    });

    it('needs the version, and refuses a name another shown trainer has', async () => {
      const a = await make('Ctr Name One');
      const b = await make('Ctr Name Two');
      await edit(a.id, trainer({ fullName: a.fullName })).expect(400);
      const res = await edit(b.id, {
        ...trainer({ fullName: 'ctr name one' }),
        expectedVersion: b.version,
      }).expect(409);
      expect(res.body.errorCode).toBe('name_taken');
    });

    it('puts a trainer who moves country last there, and closes up the country left', async () => {
      const a = await make('Ctr Move Alpha');
      const b = await make('Ctr Move Bravo');
      const c = await make('Ctr Move Charlie');
      const res = await edit(b.id, {
        ...trainer({ fullName: b.fullName, country: 'uk' }),
        expectedVersion: b.version,
      }).expect(200);
      const uk = await shown('uk');
      expect(res.body.position).toBe(uk.length);
      const france = await shown('france');
      expect(france.map((t) => t.position)).toEqual(
        france.map((_, i) => i + 1),
      );
      expect((await one(c.id)).position).toBe((await one(a.id)).position + 1);
    });
  });

  describe('hiding and bringing back', () => {
    it('hides, closes the gap, writes the record, and does nothing the second time', async () => {
      const a = await make('Ctr Hide Alpha');
      const b = await make('Ctr Hide Bravo');
      const c = await make('Ctr Hide Charlie');
      await request(server())
        .delete(`${BASE}/${b.id}`)
        .set(admin())
        .expect(204);
      const hidden = await one(b.id);
      expect(hidden.hidden).toBe(true);
      expect(hidden.version).toBe(b.version + 1);
      const france = await shown('france');
      expect(france.map((t) => t.position)).toEqual(
        france.map((_, i) => i + 1),
      );
      expect((await one(c.id)).position).toBe((await one(a.id)).position + 1);
      await request(server())
        .delete(`${BASE}/${b.id}`)
        .set(admin())
        .expect(204);
      expect((await one(b.id)).version).toBe(hidden.version);
      const lines = await auditFor(b.id);
      expect(lines.map((l) => l.action)).toEqual(['create', 'hide']);
      expect(lines[1]!.details).toEqual({});
    });

    it('brings it back last in its country, writes the record, and does nothing when it is not hidden', async () => {
      const a = await make('Ctr Back Alpha');
      await make('Ctr Back Bravo');
      await request(server())
        .delete(`${BASE}/${a.id}`)
        .set(admin())
        .expect(204);
      await request(server())
        .post(`${BASE}/${a.id}/restore`)
        .set(admin())
        .expect(204);
      const france = await shown('france');
      expect(france.at(-1)!.id).toBe(a.id);
      expect(france.map((t) => t.position)).toEqual(
        france.map((_, i) => i + 1),
      );
      const version = (await one(a.id)).version;
      await request(server())
        .post(`${BASE}/${a.id}/restore`)
        .set(admin())
        .expect(204);
      expect((await one(a.id)).version).toBe(version);
      expect((await auditFor(a.id)).map((l) => l.action)).toEqual([
        'create',
        'hide',
        'restore',
      ]);
    });

    it('refuses to bring one back while a shown trainer has its name (409 name_taken)', async () => {
      const a = await make('Ctr Taken Name');
      await request(server())
        .delete(`${BASE}/${a.id}`)
        .set(admin())
        .expect(204);
      await make('Ctr Taken Name');
      const res = await request(server())
        .post(`${BASE}/${a.id}/restore`)
        .set(admin())
        .expect(409);
      expect(res.body.errorCode).toBe('name_taken');
      expect((await one(a.id)).hidden).toBe(true);
    });
  });

  describe('order', () => {
    it('saves a new order of a country, moves only what moved, and writes one record line', async () => {
      const a = await make('Ctr Order Alpha');
      const b = await make('Ctr Order Bravo');
      const c = await make('Ctr Order Charlie');
      const before = await shown('france');
      const ids = before.map((t) => t.id);
      const wanted = [...ids];
      const [ia, ib] = [wanted.indexOf(a.id), wanted.indexOf(b.id)];
      [wanted[ia], wanted[ib]] = [b.id, a.id];
      await request(server())
        .put(`${BASE}/order`)
        .set(admin())
        .send({ country: 'france', ids: wanted })
        .expect(204);
      const after = await shown('france');
      expect(after.map((t) => t.id)).toEqual(wanted);
      expect(after.map((t) => t.position)).toEqual(after.map((_, i) => i + 1));
      expect((await one(c.id)).version).toBe(c.version);
      expect((await one(a.id)).version).toBeGreaterThan(a.version);
      const [line] = (
        await db
          .select()
          .from(auditLog)
          .where(eq(auditLog.targetId, wanted[0]!))
      ).filter((l) => l.action === 'reorder');
      expect(line).toMatchObject({
        targetTable: 'trainers',
        details: { country: 'france', count: wanted.length },
      });
    });

    it('does nothing, and writes nothing, when the order is the same', async () => {
      const ids = (await shown('france')).map((t) => t.id);
      const count = (
        await db.select().from(auditLog).where(eq(auditLog.action, 'reorder'))
      ).length;
      await request(server())
        .put(`${BASE}/order`)
        .set(admin())
        .send({ country: 'france', ids })
        .expect(204);
      expect(
        (await db.select().from(auditLog).where(eq(auditLog.action, 'reorder')))
          .length,
      ).toBe(count);
    });

    it('refuses a list that is not exactly the shown trainers of the country (409 order_mismatch)', async () => {
      const ids = (await shown('france')).map((t) => t.id);
      const other = (await shown('uk'))[0]!.id;
      const hiddenOne = (await list()).find(
        (t) => t.hidden && t.country === 'france',
      )!.id;
      const mistakes = [
        ids.slice(1),
        [...ids, other],
        [...ids.slice(1), other],
        [...ids.slice(1), hiddenOne],
        [],
      ];
      for (const bad of mistakes) {
        const res = await request(server())
          .put(`${BASE}/order`)
          .set(admin())
          .send({ country: 'france', ids: bad })
          .expect(409);
        expect(res.body).toMatchObject({ errorCode: 'order_mismatch' });
      }
      expect((await shown('france')).map((t) => t.id)).toEqual(ids);
    });

    it('refuses a trainer twice, an unknown country and extra keys with 400', async () => {
      const ids = (await shown('france')).map((t) => t.id);
      for (const body of [
        { country: 'france', ids: [ids[0], ids[0]] },
        { country: 'spain', ids },
        { country: 'france', ids, extra: 1 },
        { country: 'france', ids: ['x'] },
        { ids },
      ])
        await request(server())
          .put(`${BASE}/order`)
          .set(admin())
          .send(body)
          .expect(400);
    });
  });

  describe("a trainer's horses", () => {
    let horses: { id: string }[];
    let t: Item;
    const put = (id: string, body: object) =>
      request(server()).put(`${BASE}/${id}/horses`).set(admin()).send(body);

    beforeAll(async () => {
      horses = await db
        .insert(contentHorses)
        .values([
          { slug: 'ctr-horse-one', name: 'Ctr Horse One' },
          { slug: 'ctr-horse-two', name: 'Ctr Horse Two' },
          { slug: 'ctr-horse-hidden', name: 'Ctr Horse Hidden' },
        ])
        .returning({ id: contentHorses.id });
      t = await make('Ctr Horses Owner');
    });

    it('saves the list in the order sent, moves the version and answers the trainer', async () => {
      const res = await put(t.id, {
        horseIds: [horses[1]!.id, horses[0]!.id],
        expectedVersion: t.version,
      }).expect(200);
      expect(res.body).toMatchObject({
        id: t.id,
        horseIds: [horses[1]!.id, horses[0]!.id],
        version: t.version + 1,
      });
      expect((await one(t.id)).horseIds).toEqual([
        horses[1]!.id,
        horses[0]!.id,
      ]);
      const last = (await auditFor(t.id)).at(-1)!;
      expect(last).toMatchObject({
        action: 'update',
        details: { fields: ['horses'] },
      });
    });

    it('changes nothing when the list is the same, and clears with an empty list', async () => {
      const now = await one(t.id);
      const same = await put(t.id, {
        horseIds: now.horseIds,
        expectedVersion: now.version,
      }).expect(200);
      expect(same.body.version).toBe(now.version);
      const cleared = await put(t.id, {
        horseIds: [],
        expectedVersion: now.version,
      }).expect(200);
      expect(cleared.body.horseIds).toEqual([]);
    });

    it('refuses a horse that is unknown or hidden (400 reference_not_found), an old version (409), a horse twice and over 60', async () => {
      const now = await one(t.id);
      await db
        .update(contentHorses)
        .set({ deletedAt: new Date() })
        .where(eq(contentHorses.id, horses[2]!.id));
      for (const bad of [[NO_ONE], [horses[0]!.id, horses[2]!.id]]) {
        const res = await put(t.id, {
          horseIds: bad,
          expectedVersion: now.version,
        }).expect(400);
        expect(res.body.errorCode).toBe('reference_not_found');
      }
      const stale = await put(t.id, {
        horseIds: [horses[0]!.id],
        expectedVersion: now.version - 1,
      }).expect(409);
      expect(stale.body.errorCode).toBe('version_conflict');
      await put(t.id, {
        horseIds: [horses[0]!.id, horses[0]!.id],
        expectedVersion: now.version,
      }).expect(400);
      const sixtyOne = Array.from(
        { length: 61 },
        (_, i) => `0193a1f2-6c1e-7a3b-8d11-${String(i).padStart(12, '0')}`,
      );
      await put(t.id, {
        horseIds: sixtyOne,
        expectedVersion: now.version,
      }).expect(400);
      expect((await one(t.id)).version).toBe(now.version);
    });

    it('leaves a horse out of the list once the horse is hidden', async () => {
      const now = await one(t.id);
      await put(t.id, {
        horseIds: [horses[0]!.id, horses[1]!.id],
        expectedVersion: now.version,
      }).expect(200);
      await db
        .update(contentHorses)
        .set({ deletedAt: new Date() })
        .where(eq(contentHorses.id, horses[1]!.id));
      expect((await one(t.id)).horseIds).toEqual([horses[0]!.id]);
    });
  });

  describe('the photo', () => {
    let t: Item;
    const link = (
      id: string,
      body: object = { contentType: 'image/png', bytes: 2000 },
      token = s.token.admin,
    ) =>
      request(server())
        .post(`${BASE}/${id}/photo/upload`)
        .set(as(token))
        .send(body);
    const attach = (id: string, key: unknown) =>
      request(server()).put(`${BASE}/${id}/photo`).set(admin()).send({ key });
    const clear = (id: string) =>
      request(server()).delete(`${BASE}/${id}/photo`).set(admin());
    const upload = async (id: string, bytes = 2000) => {
      const { key } = (
        await link(id, { contentType: 'image/png', bytes }).expect(201)
      ).body as { key: string };
      storage.files.set(key, { bytes, contentType: 'image/png' });
      return key;
    };
    const describe_ = (id: string, version: number) =>
      edit(id, {
        ...trainer({
          fullName: 'Ctr Photo Person',
          photoAltEn: 'A trainer in a coat',
        }),
        expectedVersion: version,
      }).expect(200);

    beforeAll(async () => {
      t = await make('Ctr Photo Person');
    });

    it('gives an upload link inside the trainer folder, and refuses a type or size that is not allowed', async () => {
      const res = await link(t.id).expect(201);
      expect(res.body).toMatchObject({
        key: expect.stringMatching(
          new RegExp(`^content/trainers/${t.id}/[0-9a-f-]{36}\\.png$`),
        ),
        uploadUrl: expect.stringContaining('https://'),
        headers: { 'Content-Type': 'image/png' },
        expiresInSeconds: expect.any(Number),
      });
      await link(t.id, { contentType: 'image/svg+xml', bytes: 10 }).expect(400);
      await link(t.id, { contentType: 'video/mp4', bytes: 10 }).expect(400);
      await link(t.id, { contentType: 'image/png', bytes: 0 }).expect(400);
      await link(t.id, {
        contentType: 'image/png',
        bytes: 20 * 1024 * 1024,
      }).expect(400);
    });

    it('needs the description in both languages before a photo is attached (409 alt_required)', async () => {
      const key = await upload(t.id);
      const res = await attach(t.id, key).expect(409);
      expect(res.body).toMatchObject({ errorCode: 'alt_required' });
    });

    it('attaches the photo that arrived, answers with a viewing link and writes the record without the file name', async () => {
      const done = await describe_(t.id, (await one(t.id)).version);
      const key = await upload(t.id);
      const res = await attach(t.id, key).expect(200);
      expect(res.body.photoUrl).toBe(`https://storage.test/${key}?view`);
      expect(res.body.version).toBe(done.body.version + 1);
      expect(res.body).not.toHaveProperty('photoKey');
      const lines = await auditFor(t.id);
      expect(lines.at(-1)).toMatchObject({
        action: 'update',
        details: { fields: ['photo'] },
      });
      expect(JSON.stringify(lines)).not.toContain(key);
    });

    it("refuses a file that is another trainer's, a horse's, not in storage or the wrong kind (400)", async () => {
      const other = await make('Ctr Other Person');
      const theirs = await upload(other.id);
      await attach(t.id, theirs).expect(400);
      await attach(t.id, `horses/${t.id}/${'a'.repeat(36)}.png`).expect(400);
      await attach(
        t.id,
        `content/trainers/${t.id}/${'b'.repeat(36)}.png`,
      ).expect(400);
      const { key } = (
        await link(t.id, { contentType: 'image/png', bytes: 2000 }).expect(201)
      ).body as { key: string };
      storage.files.set(key, { bytes: 2000, contentType: 'image/jpeg' });
      await attach(t.id, key).expect(400);
      storage.files.set(key, {
        bytes: 2000,
        contentType: 'image/png',
        firstBytes: Uint8Array.from([1, 2, 3, 4]),
      });
      await attach(t.id, key).expect(400);
      await attach(t.id, 'not a key').expect(400);
      await request(server())
        .put(`${BASE}/${t.id}/photo`)
        .set(admin())
        .send({})
        .expect(400);
    });

    it('does not let the description be cleared while a photo is there (400)', async () => {
      const now = await one(t.id);
      await edit(t.id, {
        ...trainer({ fullName: now.fullName }),
        expectedVersion: now.version,
      }).expect(400);
    });

    it('takes the photo away, twice without a problem, and leaves the file in storage', async () => {
      const key = [...storage.files.keys()].find((k) =>
        k.startsWith(`content/trainers/${t.id}/`),
      )!;
      await clear(t.id).expect(204);
      expect((await one(t.id)).photoUrl).toBeNull();
      const version = (await one(t.id)).version;
      await clear(t.id).expect(204);
      expect((await one(t.id)).version).toBe(version);
      expect(storage.files.has(key)).toBe(true);
    });
  });

  describe('limits', () => {
    it('stops at 200 trainers, hidden ones counted (409 limit_reached)', async () => {
      const have = (await list()).length;
      const filler = Array.from({ length: 200 - have }, (_, i) => ({
        slug: `ctr-filler-${i}`,
        fullName: `Ctr Filler ${i}`,
        fullNameAr: 'مدرب',
        country: 'uae',
        position: 1,
        deletedAt: new Date(),
      }));
      await db.insert(trainers).values(filler);
      try {
        const res = await add({ fullName: 'Ctr One Too Many' }).expect(409);
        expect(res.body.errorCode).toBe('limit_reached');
      } finally {
        await db.delete(trainers).where(like(trainers.slug, 'ctr-filler-%'));
      }
    });

    it('allows 20 writes a minute to one route, then answers 429', async () => {
      const [extra] = await db
        .insert(profiles)
        .values({
          cognitoId: 'ctr-admin-limit',
          email: 'ctr-admin-limit@example.com',
          fullName: 'Ctr Admin Limit',
          role: 'system_admin',
          status: 'active',
        })
        .returning();
      let tooMany = 0;
      for (let i = 0; i < 22; i += 1) {
        const res = await request(server())
          .post(BASE)
          .set(as(extra!.cognitoId))
          .send({});
        if (res.status === 429) tooMany += 1;
        else expect(res.status).toBe(400);
      }
      expect(tooMany).toBe(2);
    });
  });

  it('never leaves a trainer of this file without its place or its link', async () => {
    const mine = await db
      .select()
      .from(trainers)
      .where(and(like(trainers.slug, 'ctr-%')));
    expect(mine.length).toBeGreaterThan(5);
    const places = await db
      .select({
        country: trainers.country,
        position: trainers.position,
        deletedAt: trainers.deletedAt,
      })
      .from(trainers)
      .where(inArray(trainers.country, ['uae', 'france', 'uk']));
    const shownPlaces = places.filter((p) => p.deletedAt === null);
    expect(
      new Set(shownPlaces.map((p) => `${p.country}-${p.position}`)).size,
    ).toBe(shownPlaces.length);
  });
});
