import type { INestApplication } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { auditLog } from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';

describe('Race entries (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const race = (fields: Record<string, unknown> = {}) => ({
    horseId: s.horseOne.id,
    raceName: 'Test Stakes',
    racecourse: 'Meydan',
    raceDate: daysFromToday(7),
    ...fields,
  });
  const add = (token: string, fields?: Record<string, unknown>) =>
    request(server()).post('/race-entries').set(as(token)).send(race(fields));

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'races');
  });
  afterAll(() => app.close());

  it('lets a trainer enter their own horse, with checked limits (R7)', async () => {
    const res = await add(s.token.one, {
      startTime: '19:30',
      metres: 1600,
    }).expect(201);
    expect(res.body).toMatchObject({
      raceName: 'Test Stakes',
      startTime: '19:30:00',
      metres: 1600,
      horse: { id: s.horseOne.id },
      trainer: { id: s.accounts.one.id },
    });
  });

  it("answers 'not found' for a horse the trainer does not train (R7)", () =>
    add(s.token.one, { horseId: s.horseTwo.id }).expect(404));

  it('refuses a date in the past, a distance out of range and owners adding races', async () => {
    await add(s.token.one, { raceDate: daysFromToday(-1) }).expect(400);
    await add(s.token.one, { metres: 799 }).expect(400);
    await add(s.token.owner).expect(403);
  });

  it('shows a trainer only their own races, and owners every race with trainer ticks (R3, R8)', async () => {
    const own = await request(server())
      .get('/race-entries')
      .set(as(s.token.two))
      .expect(200);
    expect(own.body.items).toEqual([]);

    const all = await request(server())
      .get('/race-entries')
      .set(as(s.token.owner))
      .expect(200);
    expect(all.body.items.length).toBeGreaterThan(0);

    const ticked = await request(server())
      .get('/race-entries')
      .query({ trainerId: s.accounts.two.id })
      .set(as(s.token.owner))
      .expect(200);
    expect(ticked.body.items).toEqual([]);
  });

  it('lists soonest first, page by page', async () => {
    await add(s.token.one, { raceDate: daysFromToday(1) }).expect(201);
    await add(s.token.one, { raceDate: daysFromToday(30) }).expect(201);
    const first = await request(server())
      .get('/race-entries?limit=2')
      .set(as(s.token.one))
      .expect(200);
    expect(
      first.body.items.map((r: { raceDate: string }) => r.raceDate),
    ).toEqual([daysFromToday(1), daysFromToday(7)]);
    const rest = await request(server())
      .get('/race-entries')
      .query({ limit: 2, after: first.body.next })
      .set(as(s.token.one))
      .expect(200);
    expect(
      rest.body.items.map((r: { raceDate: string }) => r.raceDate),
    ).toEqual([daysFromToday(30)]);
    expect(rest.body.next).toBeNull();
  });

  it('lets only the trainer remove their own race, and records it (decision 2)', async () => {
    const { body: entry } = await add(s.token.one, {
      raceName: 'Removal Test',
    }).expect(201);
    await request(server())
      .delete(`/race-entries/${entry.id}`)
      .set(as(s.token.two))
      .expect(404);
    await request(server())
      .delete(`/race-entries/${entry.id}`)
      .set(as(s.token.owner))
      .expect(403);
    await request(server())
      .delete(`/race-entries/${entry.id}`)
      .set(as(s.token.one))
      .expect(204);
    await request(server())
      .delete(`/race-entries/${entry.id}`)
      .set(as(s.token.one))
      .expect(404);

    const records = await db
      .select()
      .from(auditLog)
      .where(and(eq(auditLog.targetId, entry.id), eq(auditLog.action, 'hide')));
    expect(records).toHaveLength(1);
    expect(records[0]!.actorId).toBe(s.accounts.one.id);
  });

  it('keeps a trainer made an owner on their old races, without a trainer’s say over them (decision 0063)', async () => {
    const { body: entry } = await add(s.token.two, {
      horseId: s.horseTwo.id,
      raceName: 'Role Change Test',
    }).expect(201);
    const makeRole = (role: string) =>
      request(server())
        .patch(`/members/${s.accounts.two.id}/role`)
        .set(as(s.token.admin))
        .send({ role })
        .expect(200);
    await makeRole('owner');
    try {
      const list = await request(server())
        .get('/race-entries')
        .query({ trainerId: s.accounts.two.id })
        .set(as(s.token.two))
        .expect(200);
      expect(list.body.items).toEqual([
        expect.objectContaining({
          id: entry.id,
          trainer: { id: s.accounts.two.id, fullName: 'Races Trainer Two' },
        }),
      ]);
      await request(server())
        .delete(`/race-entries/${entry.id}`)
        .set(as(s.token.two))
        .expect(403);
    } finally {
      await makeRole('trainer');
    }
  });
});
