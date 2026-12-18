import type { INestApplication } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  auditLog,
  horses,
  horseTrainers,
  profiles,
} from '../src/database/schema/index.js';
import { seedStable } from './support/seed.js';
import { as, createTestApp } from './support/test-app.js';

const NO_SUCH_ID = '00000000-0000-4000-8000-000000000000';

// Decision 0077: who may remove or bring back a horse, and what happens to its name.
describe('Who removes and restores a horse (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const add = async (name: string, token = s.token.one) =>
    (
      await request(server())
        .post('/horses')
        .set(as(token))
        .send({ name })
        .expect(201)
    ).body as { id: string; slug: string };
  const remove = (token: string, id: string) =>
    request(server()).delete(`/horses/${id}`).set(as(token));
  const restore = (token: string, id: string) =>
    request(server()).post(`/horses/${id}/restore`).set(as(token));
  const deletedAt = async (id: string) =>
    (
      await db
        .select({ at: horses.deletedAt })
        .from(horses)
        .where(eq(horses.id, id))
    )[0]!.at;
  const records = (action: string, id: string) =>
    db
      .select({ id: auditLog.id })
      .from(auditLog)
      .where(and(eq(auditLog.targetId, id), eq(auditLog.action, action)));

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'hrul');
  });
  afterAll(() => app.close());

  it('lets only the trainer who added the horse remove it: another trainer 404, owners and the admin 403, and nothing changes', async () => {
    const horse = await add('Guarded Horse');
    const stranger = await add('Stranger Horse', s.token.two);

    // A trainer who does not train the horse cannot even tell it exists.
    const unseen = await remove(s.token.two, horse.id).expect(404);
    expect(unseen.body.message).toBe('Horse not found');
    await remove(s.token.one, stranger.id).expect(404);
    await remove(s.token.owner, horse.id).expect(403);
    await remove(s.token.admin, horse.id).expect(403);
    await remove(s.token.one, NO_SUCH_ID).expect(404);
    await remove(s.token.owner, NO_SUCH_ID).expect(404);
    await remove(s.token.one, 'not-a-horse').expect(400);
    await request(server()).delete(`/horses/${horse.id}`).expect(401);
    await remove(s.token.user, horse.id).expect(401);
    await remove(s.token.removed, horse.id).expect(401);

    expect(await deletedAt(horse.id)).toBeNull();
    expect(await deletedAt(stranger.id)).toBeNull();
    expect(await records('hide', horse.id)).toEqual([]);
    expect(await records('hide', stranger.id)).toEqual([]);

    await remove(s.token.one, horse.id).expect(204);
    await remove(s.token.two, stranger.id).expect(204);
  });

  it('refuses a second trainer of the horse, who did not add it (403)', async () => {
    const horse = await add('Second Trainer Horse');
    await db
      .insert(horseTrainers)
      .values({ horseId: horse.id, trainerId: s.accounts.two.id });
    await remove(s.token.two, horse.id).expect(403);
    expect(await deletedAt(horse.id)).toBeNull();
    await remove(s.token.one, horse.id).expect(204);
  });

  it('keeps a trainer made an owner from removing the horses they added (decision 0063)', async () => {
    const horse = await add('Role Horse', s.token.two);
    // No way in the API changes a role any more; set it in the database, as an old account might hold it.
    const makeRole = (role: 'owner' | 'trainer') =>
      db
        .update(profiles)
        .set({ role })
        .where(eq(profiles.id, s.accounts.two.id));
    await makeRole('owner');
    try {
      await remove(s.token.two, horse.id).expect(403);
    } finally {
      await makeRole('trainer');
    }
    expect(await deletedAt(horse.id)).toBeNull();
    await remove(s.token.two, horse.id).expect(204);
  });

  it('lets only the system admin bring a horse back (trainers, owners and signed-out callers are refused)', async () => {
    const horse = await add('Admin Only Horse');
    await remove(s.token.one, horse.id).expect(204);

    await restore(s.token.one, horse.id).expect(403);
    await restore(s.token.owner, horse.id).expect(403);
    await request(server()).post(`/horses/${horse.id}/restore`).expect(401);
    expect(await deletedAt(horse.id)).not.toBeNull();
    expect(await records('restore', horse.id)).toEqual([]);

    await restore(s.token.admin, horse.id).expect(204);
    expect(await deletedAt(horse.id)).toBeNull();
    expect(await records('restore', horse.id)).toHaveLength(1);
  });

  it('answers 404 to a restore for a horse that is not removed or does not exist, and 400 to a bad id', async () => {
    const horse = await add('Never Hidden');
    await restore(s.token.admin, horse.id).expect(404);
    await restore(s.token.admin, NO_SUCH_ID).expect(404);
    await restore(s.token.admin, 'not-a-horse').expect(400);
    expect(await records('restore', horse.id)).toEqual([]);

    // A second restore of a horse already brought back finds nothing to bring back.
    await remove(s.token.one, horse.id).expect(204);
    await restore(s.token.admin, horse.id).expect(204);
    await restore(s.token.admin, horse.id).expect(404);
    expect(await records('restore', horse.id)).toHaveLength(1);
  });

  it('lets the same name be added again after a removal, and then refuses to bring the old horse back (409)', async () => {
    const old = await add('Second Time');
    await remove(s.token.one, old.id).expect(204);

    const again = await request(server())
      .post('/horses')
      .set(as(s.token.two))
      .send({ name: 'SECOND time' })
      .expect(201);
    expect(again.body.slug).toBe('second-time');
    // Two horses with one name stay refused: the new one counts, the removed one does not.
    await request(server())
      .post('/horses')
      .set(as(s.token.one))
      .send({ name: 'Second Time' })
      .expect(409);

    const refused = await restore(s.token.admin, old.id).expect(409);
    expect(refused.body.message).toBe(
      'A horse with this name is already in the stable',
    );
    expect(await deletedAt(old.id)).not.toBeNull();
    expect(await records('restore', old.id)).toEqual([]);

    // A different name that makes the same link refuses it too.
    await remove(s.token.two, again.body.id).expect(204);
    const sameLink = await add('Second-Time');
    expect(sameLink.slug).toBe('second-time');
    await restore(s.token.admin, old.id).expect(409);

    // Once nothing stands in the way, it comes back under its own name.
    await remove(s.token.one, sameLink.id).expect(204);
    await restore(s.token.admin, old.id).expect(204);
    const back = await request(server())
      .get('/horses/second-time')
      .set(as(s.token.one))
      .expect(200);
    expect(back.body).toMatchObject({ id: old.id, name: 'Second Time' });
  });
});
