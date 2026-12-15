import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { updates } from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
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
});
