import type { INestApplication } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { auditLog, raceDays } from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';

describe('Race days (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const day = (fields: Record<string, unknown> = {}) => ({
    raceDate: daysFromToday(5),
    venue: 'meydan',
    races: [
      {
        name: 'Test Mile',
        breed: 'thoroughbred',
        raceClass: 'listed',
        ages: { minAge: 3, andUp: true },
        metres: 1600,
        surface: 'dirt',
        prizeAed: 500000,
      },
      {
        number: 2,
        breed: 'thoroughbred',
        raceClass: 'maiden',
        ages: { northernAge: 2, southernAge: 3 },
        metres: 1200,
        surface: 'dirt',
      },
    ],
    ...fields,
  });
  const add = (token: string, fields?: Record<string, unknown>) =>
    request(server()).post('/race-days').set(as(token)).send(day(fields));

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'calendar');
  });
  afterAll(() => app.close());

  it('lets the admin add a race day with its races in order', async () => {
    const res = await add(s.token.admin).expect(201);
    expect(res.body).toMatchObject({
      venue: 'meydan',
      raceDate: daysFromToday(5),
    });
    expect(res.body.races).toMatchObject([
      { position: 1, name: 'Test Mile', ages: { minAge: 3, andUp: true } },
      {
        position: 2,
        number: 2,
        name: null,
        ages: { northernAge: 2, southernAge: 3 },
      },
    ]);
  });

  it('tells every member about the new race day', async () => {
    const res = await request(server())
      .get('/notifications')
      .set(as(s.token.two))
      .expect(200);
    expect(res.body.items[0]).toMatchObject({
      kind: 'raceDay',
      raceDay: { venue: 'meydan' },
    });
  });

  it('shows the calendar to members only, from today on, soonest first', async () => {
    await db
      .insert(raceDays)
      .values({ raceDate: daysFromToday(-3), venue: 'sharjah' });
    await add(s.token.admin, {
      raceDate: daysFromToday(1),
      venue: 'alain',
    }).expect(201);
    await request(server()).get('/race-days').expect(401);
    const res = await request(server())
      .get('/race-days')
      .set(as(s.token.one))
      .expect(200);
    expect(res.body.items.map((d: { venue: string }) => d.venue)).toEqual([
      'alain',
      'meydan',
    ]);
  });

  it('refuses a second meeting at the same racecourse that day, a past date and anyone but the admin', async () => {
    await add(s.token.admin).expect(409);
    await add(s.token.admin, {
      raceDate: daysFromToday(-1),
      venue: 'abudhabi',
    }).expect(400);
    await add(s.token.owner, { venue: 'jebelali' }).expect(403);
  });

  it('lets the admin remove a race day, and records it', async () => {
    const list = await request(server())
      .get('/race-days')
      .set(as(s.token.admin));
    const meydan = list.body.items.find(
      (d: { venue: string }) => d.venue === 'meydan',
    );
    await request(server())
      .delete(`/race-days/${meydan.id}`)
      .set(as(s.token.admin))
      .expect(204);
    await request(server())
      .delete(`/race-days/${meydan.id}`)
      .set(as(s.token.admin))
      .expect(404);
    const records = await db
      .select()
      .from(auditLog)
      .where(
        and(eq(auditLog.targetId, meydan.id), eq(auditLog.action, 'remove')),
      );
    expect(records).toHaveLength(1);
  });
});
