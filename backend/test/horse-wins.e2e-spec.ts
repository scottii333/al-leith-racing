import type { INestApplication } from '@nestjs/common';
import { and, count, eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  auditLog,
  horses,
  horseTrainers,
  horseWins,
  notifications,
  wins,
} from '../src/database/schema/index.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';
import { as, createTestApp } from './support/test-app.js';

const FIELDS = [
  'country',
  'createdAt',
  'fieldSize',
  'horseId',
  'id',
  'jockey',
  'level',
  'margin',
  'metres',
  'odds',
  'prize',
  'raceDate',
  'raceName',
  'racecourse',
  'report',
  'surface',
  'winningTime',
];

describe("A trainer's wins of their horses (e2e, decision 0088)", () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const day = (n: number) => daysFromToday(-n);
  const win = (n: number, change: Record<string, unknown> = {}) => ({
    raceName: `Test race ${n}`,
    racecourse: 'Meydan',
    country: 'AE',
    raceDate: day(n),
    ...change,
  });
  const add = (token: string, horseId: string, body: object) =>
    request(server()).post(`/horses/${horseId}/wins`).set(as(token)).send(body);
  const edit = (token: string, id: string, body: object) =>
    request(server()).patch(`/horse-wins/${id}`).set(as(token)).send(body);
  const remove = (token: string, id: string) =>
    request(server()).delete(`/horse-wins/${id}`).set(as(token));
  const record = (token: string, slug: string, query = '') =>
    request(server()).get(`/horses/${slug}/wins${query}`).set(as(token));
  const added = async (n: number, change: Record<string, unknown> = {}) =>
    (await add(s.token.one, s.horseOne.id, win(n, change)).expect(201))
      .body as { id: string };

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'horse-wins');
  });
  afterAll(() => app.close());

  it('adds a win with only its four required facts, and answers it with every field, the rest null', async () => {
    const { body } = await add(s.token.one, s.horseOne.id, win(1)).expect(201);
    expect(Object.keys(body).sort()).toEqual(FIELDS);
    expect(body).toMatchObject({
      horseId: s.horseOne.id,
      raceName: 'Test race 1',
      racecourse: 'Meydan',
      country: 'AE',
      raceDate: day(1),
      level: null,
      jockey: null,
      metres: null,
      winningTime: null,
      margin: null,
      odds: null,
      fieldSize: null,
      surface: null,
      prize: null,
      report: null,
    });
    expect(body.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(typeof body.createdAt).toBe('string');
  });

  it('adds a win with every detail, trimmed, and every member who sees the horse reads it back the same', async () => {
    const full = win(2, {
      raceName: '  Test race 2 ',
      level: 'G2',
      jockey: 'Test jockey',
      metres: 1600,
      winningTime: '1:36.20',
      margin: '2 lengths',
      odds: '5/1',
      fieldSize: 12,
      surface: 'turf',
      prize: 'AED 100,000',
      report: ' Led all the way. ',
    });
    const { body } = await add(s.token.one, s.horseOne.id, full).expect(201);
    expect(body).toMatchObject({
      ...full,
      raceName: 'Test race 2',
      report: 'Led all the way.',
    });
    for (const token of [s.token.one, s.token.owner, s.token.admin]) {
      const read = await record(token, s.horseOne.slug).expect(200);
      expect(
        read.body.items.find((w: { id: string }) => w.id === body.id),
      ).toEqual(body);
    }
  });

  it('lists a horse record newest first, in pages, with the date and id of the last win as the next page', async () => {
    const all = await record(s.token.owner, s.horseOne.slug).expect(200);
    expect(all.body.next).toBeNull();
    const dates = all.body.items.map((w: { raceDate: string }) => w.raceDate);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(dates.length).toBeGreaterThanOrEqual(2);

    const first = await record(s.token.one, s.horseOne.slug, '?limit=1').expect(
      200,
    );
    expect(first.body.items).toHaveLength(1);
    expect(first.body.next).toBe(
      `${first.body.items[0].raceDate}_${first.body.items[0].id}`,
    );
    const second = await record(
      s.token.one,
      s.horseOne.slug,
      `?limit=1&after=${first.body.next}`,
    ).expect(200);
    expect(second.body.items[0].id).toBe(all.body.items[1].id);
    await record(s.token.one, s.horseOne.slug, '?after=nope').expect(400);
  });

  it('shows a trainer only the horses they train, and the wins of a horse that is not theirs are not found', async () => {
    await record(s.token.two, s.horseOne.slug).expect(404);
    await add(s.token.two, s.horseOne.id, win(3)).expect(404);
    const [{ id }] = await db
      .select({ id: horseWins.id })
      .from(horseWins)
      .where(eq(horseWins.horseId, s.horseOne.id))
      .limit(1);
    await edit(s.token.two, id!, win(3)).expect(404);
    await remove(s.token.two, id!).expect(404);
    await record(s.token.two, s.horseTwo.slug).expect(200);
    await record(s.token.one, 'nobody-here').expect(404);
    await record(s.token.owner, 'nobody-here').expect(404);
  });

  it('lets only the trainer who added the horse write: a second trainer of the horse reads, owners and the admin read', async () => {
    await db
      .insert(horseTrainers)
      .values({ horseId: s.horseOne.id, trainerId: s.accounts.two.id });
    const win1 = await added(40);
    await record(s.token.two, s.horseOne.slug).expect(200);
    for (const token of [s.token.two, s.token.owner, s.token.admin]) {
      await add(token, s.horseOne.id, win(41)).expect(403);
      await edit(token, win1.id, win(40)).expect(403);
      await remove(token, win1.id).expect(403);
    }
    await db
      .delete(horseTrainers)
      .where(
        and(
          eq(horseTrainers.horseId, s.horseOne.id),
          eq(horseTrainers.trainerId, s.accounts.two.id),
        ),
      );
    await remove(s.token.one, win1.id).expect(204);
  });

  it('refuses a request without a sign-in pass or from a removed account', async () => {
    await request(server()).get(`/horses/${s.horseOne.slug}/wins`).expect(401);
    await request(server())
      .post(`/horses/${s.horseOne.id}/wins`)
      .send(win(4))
      .expect(401);
    await request(server())
      .patch(`/horse-wins/${crypto.randomUUID()}`)
      .expect(401);
    await request(server())
      .delete(`/horse-wins/${crypto.randomUUID()}`)
      .expect(401);
    await record(s.token.removed, s.horseOne.slug).expect(401);
  });

  it('keeps one win per race and day for a horse: 409 on adding it twice, whatever the capitals, and when an edit makes it', async () => {
    const one = await added(6);
    await add(s.token.one, s.horseOne.id, win(6)).expect(409);
    await add(
      s.token.one,
      s.horseOne.id,
      win(6, { raceName: 'TEST RACE 6' }),
    ).expect(409);
    const other = await added(7);
    await edit(s.token.one, other.id, win(6)).expect(409);
    // Editing a win without changing its race is fine, and another horse may win the same race.
    await edit(s.token.one, one.id, win(6, { report: 'Won.' })).expect(200);
    await add(s.token.two, s.horseTwo.id, win(6)).expect(201);
  });

  it('edits the whole win, so a detail left out or sent as null is cleared, and nothing else changes', async () => {
    const { id } = await added(8, {
      level: 'G1',
      jockey: 'Test jockey',
      prize: 'AED 1',
    });
    const edited = await edit(
      s.token.one,
      id,
      win(8, {
        raceName: 'Renamed',
        racecourse: 'Jebel Ali',
        country: 'GB',
        jockey: null,
        margin: 'Neck',
      }),
    ).expect(200);
    expect(Object.keys(edited.body).sort()).toEqual(FIELDS);
    expect(edited.body).toMatchObject({
      id,
      horseId: s.horseOne.id,
      raceName: 'Renamed',
      racecourse: 'Jebel Ali',
      country: 'GB',
      level: null,
      jockey: null,
      prize: null,
      margin: 'Neck',
    });
    const read = await record(s.token.owner, s.horseOne.slug, '?limit=50');
    expect(read.body.items.find((w: { id: string }) => w.id === id)).toEqual(
      edited.body,
    );
    await edit(s.token.one, id, win(8, { country: 'xx' })).expect(400);
    await edit(s.token.one, crypto.randomUUID(), win(8)).expect(404);
  });

  it('removes a win for its trainer only: it leaves the record, goes in the admin record, and the admin brings it back', async () => {
    const { id } = await added(9);
    await remove(s.token.one, id).expect(204);
    await remove(s.token.one, id).expect(404);
    await edit(s.token.one, id, win(9)).expect(404);
    const read = await record(s.token.owner, s.horseOne.slug, '?limit=50');
    expect(read.body.items.map((w: { id: string }) => w.id)).not.toContain(id);
    const [hidden] = await db
      .select()
      .from(auditLog)
      .where(and(eq(auditLog.targetId, id), eq(auditLog.action, 'hide')));
    expect(hidden).toMatchObject({
      actorId: s.accounts.one.id,
      targetTable: 'horse_wins',
    });

    for (const token of [s.token.one, s.token.owner])
      await request(server())
        .post(`/horse-wins/${id}/restore`)
        .set(as(token))
        .expect(403);
    await request(server())
      .post(`/horse-wins/${id}/restore`)
      .set(as(s.token.admin))
      .expect(204);
    const back = await record(s.token.owner, s.horseOne.slug, '?limit=50');
    expect(back.body.items.map((w: { id: string }) => w.id)).toContain(id);
    const [restored] = await db
      .select()
      .from(auditLog)
      .where(and(eq(auditLog.targetId, id), eq(auditLog.action, 'restore')));
    expect(restored).toMatchObject({
      actorId: s.accounts.admin.id,
      targetTable: 'horse_wins',
    });
    await request(server())
      .post(`/horse-wins/${id}/restore`)
      .set(as(s.token.admin))
      .expect(404);
  });

  it('refuses to bring a win back when the same race was added again since', async () => {
    const { id } = await added(10);
    await remove(s.token.one, id).expect(204);
    await added(10);
    await request(server())
      .post(`/horse-wins/${id}/restore`)
      .set(as(s.token.admin))
      .expect(409);
  });

  it('never feeds the public wins: their ids do nothing to the admin’s public win routes', async () => {
    const publicBefore = await db.select({ n: count() }).from(wins);
    const { id } = await added(11);
    await request(server())
      .delete(`/admin/content/wins/${id}`)
      .set(as(s.token.admin))
      .expect(404);
    const [stillThere] = await db
      .select({ deletedAt: horseWins.deletedAt })
      .from(horseWins)
      .where(eq(horseWins.id, id));
    expect(stillThere!.deletedAt).toBeNull();
    expect(await db.select({ n: count() }).from(wins)).toEqual(publicBefore);
  });

  it('tells nobody: no notification is written when a win is added, edited or removed', async () => {
    const [before] = await db.select({ n: count() }).from(notifications);
    const { id } = await added(12);
    await edit(s.token.one, id, win(12, { report: 'Changed.' })).expect(200);
    await remove(s.token.one, id).expect(204);
    const [after] = await db.select({ n: count() }).from(notifications);
    expect(after!.n).toBe(before!.n);
  });

  it('refuses a report with a blocked word on adding and editing, and saves nothing (decision 0116)', async () => {
    const rude = win(16, { report: 'A shitty start, then he won' });
    const refused = await add(s.token.one, s.horseOne.id, rude).expect(400);
    expect(refused.body.errorCode).toBe('words_not_allowed');
    // The refused win was not kept, so the same race can be added.
    const { id } = await added(16, { report: 'Led all the way.' });
    const edited = await edit(s.token.one, id, rude).expect(400);
    expect(edited.body.errorCode).toBe('words_not_allowed');
    const [row] = await db
      .select({ report: horseWins.report })
      .from(horseWins)
      .where(eq(horseWins.id, id));
    expect(row).toEqual({ report: 'Led all the way.' });
  });

  it('keeps the horse name once it has a win, even a removed one, and lets a name stay as it is', async () => {
    const horse = (
      await request(server())
        .post('/horses')
        .set(as(s.token.one))
        .send({ name: 'Record Horse' })
        .expect(201)
    ).body as { id: string; slug: string };
    const rename = (name: string) =>
      request(server())
        .patch(`/horses/${horse.id}`)
        .set(as(s.token.one))
        .send({ name });
    await rename('Record Horse Two').expect(200);
    await rename('Record Horse').expect(200);

    const created = (await add(s.token.one, horse.id, win(13)).expect(201))
      .body as { id: string };
    await rename('Record Horse Two').expect(409);
    await rename('Record Horse').expect(200);
    await remove(s.token.one, created.id).expect(204);
    await rename('Record Horse Two').expect(409);
  });

  it('hides the wins with a removed horse and brings them back with it', async () => {
    const horse = (
      await request(server())
        .post('/horses')
        .set(as(s.token.one))
        .send({ name: 'Gone Horse' })
        .expect(201)
    ).body as { id: string; slug: string };
    const created = (await add(s.token.one, horse.id, win(14)).expect(201))
      .body as { id: string };
    await request(server())
      .delete(`/horses/${horse.id}`)
      .set(as(s.token.one))
      .expect(204);
    await record(s.token.owner, horse.slug).expect(404);
    await add(s.token.one, horse.id, win(15)).expect(404);
    await edit(s.token.one, created.id, win(14)).expect(404);
    await remove(s.token.one, created.id).expect(404);
    await request(server())
      .post(`/horses/${horse.id}/restore`)
      .set(as(s.token.admin))
      .expect(204);
    const back = await record(s.token.owner, horse.slug).expect(200);
    expect(back.body.items.map((w: { id: string }) => w.id)).toEqual([
      created.id,
    ]);
  });
});
