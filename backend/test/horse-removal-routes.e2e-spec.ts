import type { INestApplication } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { auditLog, updates } from '../src/database/schema/index.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';
import { horseWithRaceAndUpdate } from './support/stable-with-horse.js';
import { as, createTestApp } from './support/test-app.js';

// Decision 0077: every address that reaches a removed horse, its races or its updates answers "not found".
describe('Removing a horse closes every address to it (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const call = (
    method: 'get' | 'post' | 'put' | 'patch' | 'delete',
    token: string,
    path: string,
  ) => request(server())[method](path).set(as(token));

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'hroute');
  });
  afterAll(() => app.close());

  it('answers 404 on the horse, its races and every route on its updates, and writes the removal in the admin record', async () => {
    const { horse, race, updateId } = await horseWithRaceAndUpdate(
      app,
      db,
      s,
      'Closed Horse',
    );
    await call('delete', s.token.one, `/horses/${horse.id}`).expect(204);

    for (const token of [s.token.one, s.token.owner, s.token.admin])
      await call('get', token, `/horses/${horse.slug}`).expect(404);
    await call('get', s.token.owner, `/race-entries/${race.id}`).expect(404);
    await call('get', s.token.one, `/race-entries/${race.id}`).expect(404);
    // Every route on an update finds it first, so each one answers "not found".
    const onUpdate = `/updates/${updateId}`;
    await call('get', s.token.owner, onUpdate).expect(404);
    await call('put', s.token.owner, `${onUpdate}/like`).expect(404);
    await call('get', s.token.owner, `${onUpdate}/likes`).expect(404);
    await call('post', s.token.owner, `${onUpdate}/views`).expect(404);
    await call('get', s.token.owner, `${onUpdate}/views`).expect(404);
    await call('get', s.token.owner, `${onUpdate}/comments`).expect(404);
    await call('post', s.token.owner, `${onUpdate}/comments`)
      .send({ body: 'Hello' })
      .expect(404);
    await call('post', s.token.owner, '/reports')
      .send({ kind: 'update', id: updateId, reason: 'spam' })
      .expect(404);

    const [record] = await db
      .select({ actorId: auditLog.actorId, targetTable: auditLog.targetTable })
      .from(auditLog)
      .where(and(eq(auditLog.targetId, horse.id), eq(auditLog.action, 'hide')));
    expect(record).toEqual({
      actorId: s.accounts.one.id,
      targetTable: 'horses',
    });
    const shown = await call(
      'get',
      s.token.admin,
      '/audit-log?limit=50',
    ).expect(200);
    expect(shown.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: 'hide',
          targetTable: 'horses',
          targetId: horse.id,
        }),
      ]),
    );
    await db.delete(updates).where(eq(updates.id, updateId));
  });

  it('refuses to add a race to a removed horse, to move a race to it, or to edit or remove it again', async () => {
    const { horse, updateId } = await horseWithRaceAndUpdate(
      app,
      db,
      s,
      'Ghost Horse',
    );
    await call('delete', s.token.one, `/horses/${horse.id}`).expect(204);

    const race = {
      raceName: 'Ghost Stakes',
      racecourse: 'Meydan',
      raceDate: daysFromToday(10),
    };
    await call('post', s.token.one, '/race-entries')
      .send({ horseId: horse.id, ...race })
      .expect(404);
    const other = await call('post', s.token.one, '/race-entries')
      .send({ horseId: s.horseOne.id, ...race })
      .expect(201);
    await call('patch', s.token.one, `/race-entries/${other.body.id}`)
      .send({ horseId: horse.id, ...race })
      .expect(404);
    await call('patch', s.token.one, `/horses/${horse.id}`)
      .send({ name: 'Ghost Horse' })
      .expect(404);
    await call('delete', s.token.one, `/horses/${horse.id}`).expect(404);

    const records = await db
      .select({ id: auditLog.id })
      .from(auditLog)
      .where(and(eq(auditLog.targetId, horse.id), eq(auditLog.action, 'hide')));
    expect(records).toHaveLength(1);
    await db.delete(updates).where(eq(updates.id, updateId));
  });
});
