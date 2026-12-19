import type { INestApplication } from '@nestjs/common';
import { and, count, eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  auditLog,
  contentHorses,
  profiles,
  wins,
} from '../src/database/schema/index.js';
import { MAX_CONTENT_HORSES } from '../src/content/horses/content-horses.schemas.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';
import { as, createTestApp } from './support/test-app.js';

type Item = {
  id: string;
  slug: string;
  name: string;
  bredIn: string | null;
  hidden: boolean;
  version: number;
  updatedAt: string;
};

describe('Public horses, admin routes (e2e, content-api.md)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  // A write is limited to 20 a minute per account, so the admin tests take turns across several admin accounts.
  const admins: string[] = [];
  let writes = 0;
  const admin = () => {
    writes += 1;
    return as(admins[Math.floor(writes / 8) % admins.length]!);
  };
  const add = (body: Record<string, unknown>, token?: string) =>
    request(server())
      .post('/admin/content/horses')
      .set(token ? as(token) : admin())
      .send(body);
  const edit = (id: string, body: Record<string, unknown>) =>
    request(server())
      .patch(`/admin/content/horses/${id}`)
      .set(admin())
      .send(body);
  const hide = (id: string) =>
    request(server()).delete(`/admin/content/horses/${id}`).set(admin());
  const restore = (id: string) =>
    request(server()).post(`/admin/content/horses/${id}/restore`).set(admin());
  const made = async (name: string, bredIn: string | null = 'GB') =>
    (await add({ name, bredIn }).expect(201)).body as Item;
  const records = (id: string) =>
    db
      .select({ action: auditLog.action, details: auditLog.details })
      .from(auditLog)
      .where(and(eq(auditLog.targetTable, 'horses'), eq(auditLog.targetId, id)))
      .orderBy(auditLog.id);

  beforeAll(async () => {
    const created = await createTestApp();
    app = created.app;
    db = created.db;
    s = await seedStable(db, 'chz');
    const rows = Array.from({ length: 12 }, (_, n) => ({
      cognitoId: `chz-admin-${n}`,
      email: `chz-admin-${n}@example.com`,
      fullName: `Chz Admin ${n}`,
      role: 'system_admin' as const,
      status: 'active' as const,
    }));
    await db.insert(profiles).values(rows);
    admins.push(...rows.map((r) => r.cognitoId));
  });
  afterAll(() => app.close());

  it('lets the admin add a horse: a link from the name, version 1, never cached', async () => {
    const res = await add({ name: 'Chz Alpha Star', bredIn: 'FR' }).expect(201);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toMatchObject({
      slug: 'chz-alpha-star',
      name: 'Chz Alpha Star',
      bredIn: 'FR',
      hidden: false,
      version: 1,
    });
    expect(res.body.updatedAt).toMatch(/^\d{4}-\d\d-\d\dT.*\.\d{3}Z$/);
    expect(await records(res.body.id)).toEqual([
      { action: 'create', details: {} },
    ]);
  });

  it('adds a horse without a bred-in place as null, and gives a clashing link a number', async () => {
    const first = await made('Chz Beta', null);
    expect(first.bredIn).toBeNull();
    await edit(first.id, {
      name: 'Chz Beta Renamed',
      bredIn: null,
      expectedVersion: 1,
    }).expect(200);
    // The old name is free, but its link is kept, so the next one gets -2.
    const again = await made('Chz Beta');
    expect(again.slug).toBe('chz-beta-2');
  });

  it('lists every horse A to Z whatever the capitals, hidden ones too, never cached', async () => {
    const a = await made('chz zebra');
    const b = await made('Chz Aardvark');
    await hide(a.id).expect(204);
    const res = await request(server())
      .get('/admin/content/horses')
      .set(admin())
      .expect(200);
    expect(res.headers['cache-control']).toBe('no-store');
    const items = res.body.items as Item[];
    expect(res.body.total).toBe(items.length);
    const names = items.map((i) => i.name.toLowerCase());
    expect(names).toEqual([...names].sort());
    expect(items.find((i) => i.id === a.id)).toMatchObject({ hidden: true });
    expect(items.find((i) => i.id === b.id)).toMatchObject({ hidden: false });
    expect(Object.keys(items[0]!).sort()).toEqual(
      ['bredIn', 'hidden', 'id', 'name', 'slug', 'updatedAt', 'version'].sort(),
    );
  });

  it('edits the whole horse with the version, keeps the link, and writes only the changed field names', async () => {
    const horse = await made('Chz Gamma');
    const res = await edit(horse.id, {
      name: 'Chz Gamma Prime',
      bredIn: 'GB',
      expectedVersion: horse.version,
    }).expect(200);
    expect(res.body).toMatchObject({
      slug: 'chz-gamma',
      name: 'Chz Gamma Prime',
      version: 2,
    });
    expect(await records(horse.id)).toEqual([
      { action: 'create', details: {} },
      { action: 'update', details: { fields: ['name'] } },
    ]);
    const cleared = await edit(horse.id, {
      name: 'Chz Gamma Prime',
      expectedVersion: 2,
    }).expect(200);
    expect(cleared.body).toMatchObject({ bredIn: null, version: 3 });
    expect((await records(horse.id)).at(-1)).toEqual({
      action: 'update',
      details: { fields: ['bredIn'] },
    });
    expect(JSON.stringify(await records(horse.id))).not.toContain('Prime');
  });

  it('saves nothing and writes no record when nothing changed', async () => {
    const horse = await made('Chz Same');
    const res = await edit(horse.id, {
      name: 'Chz Same',
      bredIn: 'GB',
      expectedVersion: 1,
    }).expect(200);
    expect(res.body.version).toBe(1);
    expect(await records(horse.id)).toHaveLength(1);
  });

  it('answers 409 version_conflict for a stale version and saves nothing', async () => {
    const horse = await made('Chz Delta');
    await edit(horse.id, { name: 'Chz Delta Two', expectedVersion: 1 }).expect(
      200,
    );
    const res = await edit(horse.id, {
      name: 'Chz Delta Late',
      expectedVersion: 1,
    }).expect(409);
    expect(res.body).toMatchObject({ errorCode: 'version_conflict' });
    const [row] = await db
      .select({ name: contentHorses.name })
      .from(contentHorses)
      .where(eq(contentHorses.id, horse.id));
    expect(row!.name).toBe('Chz Delta Two');
  });

  it('answers 409 name_taken for a shown name whatever the capitals, on add and on edit', async () => {
    const horse = await made('Chz Epsilon');
    const other = await made('Chz Zeta');
    const clash = await add({ name: 'CHZ EPSILON' }).expect(409);
    expect(clash.body).toMatchObject({ errorCode: 'name_taken' });
    const rename = await edit(other.id, {
      name: 'chz epsilon',
      expectedVersion: 1,
    }).expect(409);
    expect(rename.body).toMatchObject({ errorCode: 'name_taken' });
    expect(horse.version).toBe(1);
  });

  it('hides a horse, writes the record, and lets its name be used again; restore then says name_taken', async () => {
    const horse = await made('Chz Eta');
    await hide(horse.id).expect(204);
    await hide(horse.id).expect(204);
    const reuse = await made('Chz Eta');
    expect(reuse.slug).toBe('chz-eta-2');
    const blocked = await restore(horse.id).expect(409);
    expect(blocked.body).toMatchObject({ errorCode: 'name_taken' });
    await hide(reuse.id).expect(204);
    await restore(horse.id).expect(204);
    await restore(horse.id).expect(204);
    expect((await records(horse.id)).map((r) => r.action)).toEqual([
      'create',
      'hide',
      'restore',
    ]);
    const list = await request(server())
      .get('/admin/content/horses')
      .set(admin())
      .expect(200);
    expect(
      (list.body.items as Item[]).find((i) => i.id === horse.id),
    ).toMatchObject({ hidden: false, version: 3 });
  });

  it('refuses to hide a horse a shown win uses (horse_in_use) until the win is hidden', async () => {
    const horse = await made('Chz Theta');
    const [win] = await db
      .insert(wins)
      .values({
        slug: 'chz-theta-win',
        horseId: horse.id,
        raceDate: daysFromToday(-10),
        country: 'uae',
        raceNameEn: 'Chz Stakes',
        raceNameAr: 'سباق',
        racecourseEn: 'Meydan',
        racecourseAr: 'ميدان',
        categoryEn: 'Maiden',
        categoryAr: 'مبتدئين',
        reportEn: 'Won.',
        reportAr: 'فاز.',
      })
      .returning({ id: wins.id });
    const res = await hide(horse.id).expect(409);
    expect(res.body).toMatchObject({ errorCode: 'horse_in_use' });
    expect((await records(horse.id)).map((r) => r.action)).toEqual(['create']);
    await db
      .update(wins)
      .set({ deletedAt: new Date() })
      .where(eq(wins.id, win!.id));
    await hide(horse.id).expect(204);
  });

  it('answers 404 for an id that does not exist or is not a UUID', async () => {
    const missing = '0193a1f2-7d00-7000-8000-00000000ffff';
    await edit(missing, { name: 'Chz Nobody', expectedVersion: 1 }).expect(404);
    await hide(missing).expect(404);
    await restore(missing).expect(404);
    await edit('nope', { name: 'Chz Nobody', expectedVersion: 1 }).expect(404);
    await hide('nope').expect(404);
    await restore('nope').expect(404);
  });

  it('refuses a bad form with 400 and saves nothing', async () => {
    const before = await db
      .select({ id: contentHorses.id })
      .from(contentHorses);
    const bad: Record<string, unknown>[] = [
      {},
      { name: '' },
      { name: 'A'.repeat(31) },
      { name: 'Chz 7' },
      { name: '<b>Chz</b>' },
      { name: 'Chz\u202Eevil' },
      { name: 'Chz Ok', bredIn: 'XX' },
      { name: 'Chz Ok', bredIn: '' },
      { name: 'Chz Ok', slug: 'made-up' },
      { name: 'Chz Ok', photoKey: 'content/horses/x.jpg' },
      { name: 'Chz Ok', expectedVersion: 1 },
    ];
    for (const body of bad) await add(body).expect(400);
    const horse = await made('Chz Iota');
    await edit(horse.id, { name: 'Chz Iota' }).expect(400);
    await edit(horse.id, { name: 'Chz Iota', expectedVersion: 0 }).expect(400);
    await edit(horse.id, {
      name: 'Chz Iota',
      expectedVersion: 1,
      hidden: true,
    }).expect(400);
    const after = await db.select({ id: contentHorses.id }).from(contentHorses);
    expect(after.length).toBe(before.length + 1);
  });

  it('allows only the system admin: 401 signed out, 403 for an owner and a trainer, on every address', async () => {
    const horse = await made('Chz Kappa');
    const id = horse.id;
    const calls: [string, string, Record<string, unknown>?][] = [
      ['get', '/admin/content/horses'],
      ['post', '/admin/content/horses', { name: 'Chz Nope' }],
      [
        'patch',
        `/admin/content/horses/${id}`,
        { name: 'Chz Nope', expectedVersion: 1 },
      ],
      ['delete', `/admin/content/horses/${id}`],
      ['post', `/admin/content/horses/${id}/restore`],
    ];
    for (const [method, path, body] of calls) {
      const call = (headers: Record<string, string>) =>
        (
          request(server()) as unknown as Record<
            string,
            (p: string) => request.Test
          >
        )[method]!(path)
          .set(headers)
          .send(body);
      await call({}).expect(401);
      await call(as(s.token.owner)).expect(403);
      await call(as(s.token.one)).expect(403);
      await call(as(s.token.removed)).expect(401);
    }
    const [row] = await db
      .select({
        version: contentHorses.version,
        deletedAt: contentHorses.deletedAt,
      })
      .from(contentHorses)
      .where(eq(contentHorses.id, id));
    expect(row).toEqual({ version: 1, deletedAt: null });
    expect(await records(id)).toHaveLength(1);
  });

  it('limits writes to 20 a minute per account with 429', async () => {
    const results: number[] = [];
    for (let i = 0; i < 22; i += 1)
      results.push((await add({ name: 'Chz Flood' }, s.token.admin)).status);
    expect(results).toContain(429);
  });

  it('stops adding at the cap with 409 limit_reached', async () => {
    const [{ total }] = await db.select({ total: count() }).from(contentHorses);
    const letters = (n: number) =>
      [n % 26, Math.floor(n / 26) % 26, Math.floor(n / 676)]
        .map((d) => String.fromCharCode(97 + d))
        .join('');
    const fillers = Array.from(
      { length: MAX_CONTENT_HORSES - total },
      (_, n) => ({
        slug: `chz-fill-${letters(n)}`,
        name: `Chz Fill ${letters(n)}`,
      }),
    );
    const inserted = await db
      .insert(contentHorses)
      .values(fillers)
      .returning({ id: contentHorses.id });
    try {
      const res = await add({ name: 'Chz Over The Cap' }).expect(409);
      expect(res.body).toMatchObject({ errorCode: 'limit_reached' });
    } finally {
      await db.delete(contentHorses).where(
        inArray(
          contentHorses.id,
          inserted.map((r) => r.id),
        ),
      );
    }
  });
});
