import type { INestApplication } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  horses,
  notifications,
  raceEntries,
} from '../src/database/schema/index.js';
import {
  HORSES_PER_DAY,
  RACES_PER_DAY,
} from '../src/notifications/flood-limit.js';
import { pruneReadNotifications } from '../src/notifications/notifications.repository.js';
import { daysFromToday } from './support/dates.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

// T-06: a trainer cannot flood the owners and the admin with "new horse" and "new race" lines.
describe('Notification flooding by a trainer (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const told = async (kind: string) =>
    (
      await db
        .select({ count: sql<number>`count(*)::int` })
        .from(notifications)
        .where(
          and(
            eq(notifications.profileId, s.accounts.owner.id),
            eq(notifications.kind, kind),
          ),
        )
    )[0]!.count;
  const addHorse = (token: string, name: string) =>
    request(server()).post('/horses').set(as(token)).send({ name });
  const addRace = (token: string, raceName: string) =>
    request(server())
      .post('/race-entries')
      .set(as(token))
      .send({
        horseId: s.horseOne.id,
        raceName,
        racecourse: 'Meydan',
        raceDate: daysFromToday(9),
      });

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'flood');
  });
  afterAll(() => app.close());

  it('tells the owners once when the same horse is added, removed and added again', async () => {
    const before = await told('horseAdded');
    const first = await addHorse(s.token.one, 'Loop Horse').expect(201);
    await request(server())
      .delete(`/horses/${first.body.id}`)
      .set(as(s.token.one))
      .expect(204);
    await addHorse(s.token.one, 'Loop Horse').expect(201);
    expect(await told('horseAdded')).toBe(before + 1);
  });

  it('tells the owners once when the same race is added, removed and added again', async () => {
    const before = await told('raceAdded');
    const first = await addRace(s.token.one, 'Loop Stakes').expect(201);
    await request(server())
      .delete(`/race-entries/${first.body.id}`)
      .set(as(s.token.one))
      .expect(204);
    await addRace(s.token.one, 'Loop Stakes').expect(201);
    expect(await told('raceAdded')).toBe(before + 1);
  });

  it('still tells them about a different horse or race', async () => {
    const horsesBefore = await told('horseAdded');
    const racesBefore = await told('raceAdded');
    await addHorse(s.token.one, 'Another Horse').expect(201);
    await addRace(s.token.one, 'Another Stakes').expect(201);
    expect(await told('horseAdded')).toBe(horsesBefore + 1);
    expect(await told('raceAdded')).toBe(racesBefore + 1);
  });

  it('stops a trainer at the daily number of horses, removed ones included, and not another trainer', async () => {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(horses)
      .where(eq(horses.addedBy, s.accounts.one.id));
    const room = HORSES_PER_DAY - count!;
    await db.insert(horses).values(
      Array.from({ length: room }, (_, i) => ({
        slug: `flood-fill-${i}`,
        name: `Flood Fill ${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`,
        addedBy: s.accounts.one.id,
        deletedAt: new Date(),
      })),
    );
    const refused = await addHorse(s.token.one, 'One Too Many').expect(429);
    expect(refused.body.message).toBe('Too many horses added today');
    await addHorse(s.token.two, 'Other Trainer Horse').expect(201);
  });

  it('stops a trainer at the daily number of races', async () => {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(raceEntries)
      .where(eq(raceEntries.addedBy, s.accounts.one.id));
    await db.insert(raceEntries).values(
      Array.from({ length: RACES_PER_DAY - count! }, (_, i) => ({
        horseId: s.horseOne.id,
        trainerId: s.accounts.one.id,
        addedBy: s.accounts.one.id,
        raceName: `Flood Race ${i}`,
        racecourse: 'Meydan',
        raceDate: daysFromToday(20),
        deletedAt: new Date(),
      })),
    );
    const refused = await addRace(s.token.one, 'One Too Many').expect(429);
    expect(refused.body.message).toBe('Too many races added today');
  });

  it('deletes read lines older than 90 days and keeps unread and recent ones', async () => {
    const old = sql`now() - interval '91 days'`;
    const rows = await db
      .insert(notifications)
      .values([
        {
          profileId: s.accounts.owner.id,
          kind: 'horseAdded',
          horseId: s.horseOne.id,
          readAt: new Date(),
          createdAt: sql`now() - interval '91 days'` as unknown as Date,
        },
        {
          profileId: s.accounts.owner.id,
          kind: 'horseAdded',
          horseId: s.horseTwo.id,
          createdAt: old as unknown as Date,
        },
        {
          profileId: s.accounts.admin.id,
          kind: 'horseAdded',
          horseId: s.horseOne.id,
          readAt: new Date(),
        },
      ])
      .returning({ id: notifications.id });
    expect(await pruneReadNotifications(db)).toBeGreaterThanOrEqual(1);
    const left = await db
      .select({ id: notifications.id })
      .from(notifications)
      .where(
        sql`${notifications.id} in (${sql.join(
          rows.map((r) => sql`${r.id}`),
          sql`, `,
        )})`,
      );
    expect(left.map((r) => r.id).sort()).toEqual(
      [rows[1]!.id, rows[2]!.id].sort(),
    );
  });
});
