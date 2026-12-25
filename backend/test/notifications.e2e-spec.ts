import type { INestApplication } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  devices,
  notifications,
  profiles,
  updates,
} from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';
import { updateTools } from './support/update-tools.js';

describe('Notifications (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let made: Awaited<ReturnType<typeof createTestApp>>;
  let s: Awaited<ReturnType<typeof seedStable>>;
  let updateId: string;
  const server = () => app.getHttpServer();
  const listFor = (token: string) =>
    request(server()).get('/notifications').set(as(token)).expect(200);
  const { upload, post } = updateTools(
    () => server(),
    () => made.storage,
    () => s,
  );

  beforeAll(async () => {
    made = await createTestApp();
    ({ app, db } = made);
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

  describe("a trainer's new update (R3, R10)", () => {
    type Line = { kind: string; update: { id: string } | null };
    const linesAbout = async (token: string, id: string) =>
      ((await listFor(token)).body.items as Line[]).filter(
        (item) => item.update?.id === id,
      );
    const unread = async (token: string) =>
      (
        await request(server())
          .get('/notifications/unread-count')
          .set(as(token))
          .expect(200)
      ).body.count as number;
    const newPosts = () =>
      db.select().from(notifications).where(eq(notifications.kind, 'newPost'));

    it('tells the owners and the admin, never a trainer, a removed account or a public user', async () => {
      const { id } = await post(1, { horseId: s.horseOne.id });
      for (const token of [s.token.owner, s.token.admin]) {
        const lines = await linesAbout(token, id);
        expect(lines).toHaveLength(1);
        expect(lines[0]).toMatchObject({
          kind: 'newPost',
          readAt: null,
          actor: { id: s.accounts.one.id, fullName: s.accounts.one.fullName },
          update: {
            id,
            horse: { slug: s.horseOne.slug, name: s.horseOne.name },
          },
        });
      }
      for (const token of [s.token.one, s.token.two])
        expect(await linesAbout(token, id)).toEqual([]);
      const neverTold = await db
        .select({ id: notifications.id })
        .from(notifications)
        .innerJoin(profiles, eq(profiles.id, notifications.profileId))
        .where(
          and(
            eq(notifications.updateId, id),
            inArray(profiles.cognitoId, [s.token.removed, s.token.user]),
          ),
        );
      expect(neverTold).toEqual([]);
    });

    it('tells of 20 a day from one trainer, removed ones counting, and saves the rest quietly', async () => {
      const two = { trainerId: s.accounts.two.id, postedBy: s.accounts.two.id };
      const asTwo = async () => {
        const key = await upload('image/jpeg', 1000, s.token.two);
        const res = await request(server())
          .post('/updates')
          .set(as(s.token.two))
          .send({ media: [{ key }] })
          .expect(201);
        return (res.body as { id: string }).id;
      };
      // One from before the last 24 hours, which must not count.
      const yesterday = new Date(Date.now() - 25 * 60 * 60 * 1000);
      await db.insert(updates).values({ ...two, createdAt: yesterday });
      await db
        .insert(updates)
        .values(
          Array.from({ length: 19 }, () => ({ ...two, deletedAt: new Date() })),
        );

      const twentieth = await asTwo();
      expect(await linesAbout(s.token.owner, twentieth)).toHaveLength(1);
      const twentyFirst = await asTwo();
      expect(await linesAbout(s.token.owner, twentyFirst)).toEqual([]);
      expect(await linesAbout(s.token.admin, twentyFirst)).toEqual([]);
      await request(server())
        .get(`/updates/${twentyFirst}`)
        .set(as(s.token.owner))
        .expect(200);
    });

    it("pushes it once to an owner's iPhone, never to the trainer's", async () => {
      const [mine, trainers] = ['a1'.repeat(32), 'b2'.repeat(32)];
      await db.insert(devices).values([
        { profileId: s.accounts.owner.id, pushToken: mine, platform: 'ios' },
        { profileId: s.accounts.one.id, pushToken: trainers, platform: 'ios' },
      ]);
      const { id } = await post(1);
      await made.pushService.flush();
      await made.pushService.flush();

      const pushes = made.push
        .pushesTo(mine)
        .filter((push) => push.message.data?.updateId === id);
      expect(pushes).toHaveLength(1);
      expect(pushes[0]!.message.data).toMatchObject({ kind: 'newPost' });
      expect(made.push.pushesTo(trainers)).toEqual([]);
      await db
        .delete(devices)
        .where(inArray(devices.pushToken, [mine, trainers]));
    });

    it('tells them once when the same post is sent twice, at the same moment or later', async () => {
      const clientId = '0193b6a2-7c1e-7d3a-9f00-6a5b4c3d2e1f';
      const media = [{ key: await upload() }];
      const send = () =>
        request(server())
          .post('/updates')
          .set(as(s.token.one))
          .send({ clientId, media })
          .expect(201);
      const [first, second] = await Promise.all([send(), send()]);
      const later = await send();

      expect(second.body.id).toBe(first.body.id);
      expect(later.body.id).toBe(first.body.id);
      for (const token of [s.token.owner, s.token.admin])
        expect(await linesAbout(token, first.body.id)).toHaveLength(1);
    });

    it('tells nobody when the post is refused', async () => {
      const before = (await newPosts()).length;
      const media = [{ key: await upload() }];
      // Another trainer's horse.
      await request(server())
        .post('/updates')
        .set(as(s.token.one))
        .send({ media, horseId: s.horseTwo.id })
        .expect(400);
      await request(server())
        .post('/updates')
        .set(as(s.token.owner))
        .send({ media })
        .expect(403);
      expect(await newPosts()).toHaveLength(before);
    });

    it('hides the line while the update is removed, and brings the same one back when it is restored', async () => {
      const { id } = await post(1);
      const [line] = await linesAbout(s.token.owner, id);
      const before = await unread(s.token.owner);
      const saved = (await newPosts()).length;

      await request(server())
        .delete(`/updates/${id}`)
        .set(as(s.token.one))
        .expect(204);
      expect(await linesAbout(s.token.owner, id)).toEqual([]);
      expect(await unread(s.token.owner)).toBe(before - 1);

      await request(server())
        .post(`/updates/${id}/restore`)
        .set(as(s.token.admin))
        .expect(204);
      expect(await linesAbout(s.token.owner, id)).toEqual([line]);
      expect(await unread(s.token.owner)).toBe(before);
      expect(await newPosts()).toHaveLength(saved);
    });
  });
});
