import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { updates } from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';

describe('Notifications (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  let updateId: string;
  const server = () => app.getHttpServer();
  const listFor = (token: string) =>
    request(server()).get('/notifications').set(as(token)).expect(200);

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'notices');
    const [update] = await db
      .insert(updates)
      .values({
        trainerId: s.accounts.one.id,
        horseId: s.horseOne.id,
        postedBy: s.accounts.one.id,
      })
      .returning();
    updateId = update!.id;
  });
  afterAll(() => app.close());

  it('tells the trainer who posted about a like, once, and never about their own (R10)', async () => {
    await request(server())
      .put(`/updates/${updateId}/like`)
      .set(as(s.token.owner))
      .expect(204);
    await request(server())
      .put(`/updates/${updateId}/like`)
      .set(as(s.token.owner))
      .expect(204);
    await request(server())
      .put(`/updates/${updateId}/like`)
      .set(as(s.token.one))
      .expect(204);

    const res = await listFor(s.token.one);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0]).toMatchObject({
      kind: 'postLiked',
      readAt: null,
      actor: { id: s.accounts.owner.id },
      update: { id: updateId, horse: { slug: s.horseOne.slug } },
    });
  });

  it('does not tell the trainer again when the same member unlikes and likes again', async () => {
    const toggle = (method: 'put' | 'delete') =>
      request(server())
        [method](`/updates/${updateId}/like`)
        .set(as(s.token.owner))
        .expect(204);
    await toggle('delete');
    await toggle('put');
    await toggle('delete');
    await toggle('put');
    const res = await listFor(s.token.one);
    expect(res.body.items).toHaveLength(1);
  });

  it('tells the trainer who posted about a comment', async () => {
    await request(server())
      .post(`/updates/${updateId}/comments`)
      .set(as(s.token.admin))
      .send({ body: 'Looks well' })
      .expect(201);
    const res = await listFor(s.token.one);
    expect(res.body.items[0]).toMatchObject({
      kind: 'newComment',
      actor: { id: s.accounts.admin.id },
    });
  });

  it('keeps each member to their own notifications (R3)', async () => {
    expect((await listFor(s.token.two)).body.items).toEqual([]);
    const [mine] = (await listFor(s.token.one)).body.items;
    await request(server())
      .post(`/notifications/${mine.id}/read`)
      .set(as(s.token.two))
      .expect(404);
  });

  it('counts unread, and marks one or all as read', async () => {
    const count = () =>
      request(server()).get('/notifications/unread-count').set(as(s.token.one));
    expect((await count()).body).toEqual({ count: 2 });
    const [newest] = (await listFor(s.token.one)).body.items;
    await request(server())
      .post(`/notifications/${newest.id}/read`)
      .set(as(s.token.one))
      .expect(204);
    expect((await count()).body).toEqual({ count: 1 });
    await request(server())
      .post('/notifications/read-all')
      .set(as(s.token.one))
      .expect(204);
    expect((await count()).body).toEqual({ count: 0 });
  });

  it('drops notifications about an update that was removed', async () => {
    await request(server())
      .delete(`/updates/${updateId}`)
      .set(as(s.token.one))
      .expect(204);
    expect((await listFor(s.token.one)).body.items).toEqual([]);
  });

  describe("a trainer's new horse or race (R3, R10)", () => {
    const kindsFor = async (token: string) =>
      (await listFor(token)).body.items.map(
        (item: { kind: string }) => item.kind,
      );

    it('tells the owners and the admin about a new horse, never the trainers', async () => {
      const horse = await request(server())
        .post('/horses')
        .set(as(s.token.one))
        .send({ name: 'Notice Comet' })
        .expect(201);
      for (const token of [s.token.owner, s.token.admin]) {
        const [newest] = (await listFor(token)).body.items;
        expect(newest).toMatchObject({
          kind: 'horseAdded',
          readAt: null,
          actor: { id: s.accounts.one.id },
          horse: { slug: horse.body.slug, name: 'Notice Comet' },
        });
      }
      expect(await kindsFor(s.token.one)).not.toContain('horseAdded');
      expect(await kindsFor(s.token.two)).not.toContain('horseAdded');
    });

    it('tells the owners and the admin about a new race, with its horse', async () => {
      const raceDate = daysFromToday(7);
      const race = await request(server())
        .post('/race-entries')
        .set(as(s.token.one))
        .send({
          horseId: s.horseOne.id,
          raceName: 'Notice Stakes',
          racecourse: 'Meydan',
          raceDate,
        })
        .expect(201);
      for (const token of [s.token.owner, s.token.admin]) {
        const [newest] = (await listFor(token)).body.items;
        expect(newest).toMatchObject({
          kind: 'raceAdded',
          actor: { id: s.accounts.one.id },
          raceEntry: {
            id: race.body.id,
            raceName: 'Notice Stakes',
            racecourse: 'Meydan',
            raceDate,
            horse: { slug: s.horseOne.slug, name: s.horseOne.name },
          },
        });
      }
      expect(await kindsFor(s.token.one)).not.toContain('raceAdded');
      expect(await kindsFor(s.token.two)).not.toContain('raceAdded');
    });

    it('sends nothing when the race is refused', async () => {
      const before = (await listFor(s.token.owner)).body.items.length;
      await request(server())
        .post('/race-entries')
        .set(as(s.token.two))
        .send({
          horseId: s.horseOne.id,
          raceName: 'Not My Horse Stakes',
          racecourse: 'Meydan',
          raceDate: daysFromToday(7),
        })
        .expect(404);
      expect((await listFor(s.token.owner)).body.items).toHaveLength(before);
    });

    it('drops the notification when the trainer removes the race', async () => {
      const [newest] = (await listFor(s.token.owner)).body.items;
      const count = () =>
        request(server())
          .get('/notifications/unread-count')
          .set(as(s.token.owner));
      const unreadBefore = (await count()).body.count;
      await request(server())
        .delete(`/race-entries/${newest.raceEntry.id}`)
        .set(as(s.token.one))
        .expect(204);
      expect(await kindsFor(s.token.owner)).not.toContain('raceAdded');
      expect((await count()).body.count).toBe(unreadBefore - 1);
    });
  });
});
