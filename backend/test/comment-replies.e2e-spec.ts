import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { and, eq } from 'drizzle-orm';
import type { Database } from '../src/database/database.js';
import {
  notifications,
  profiles,
  reports,
  updateComments,
  updates,
} from '../src/database/schema/index.js';
import { notifyReplyRecipients } from '../src/notifications/notifications.repository.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

// Decision 0086: a reply is a comment on a top-level comment, one level only.
describe('Comment replies (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  let updateId: string;
  let otherUpdateId: string;
  const server = () => app.getHttpServer();
  const path = () => `/updates/${updateId}/comments`;

  async function postUpdate(trainerId: string, horseId: string) {
    const [update] = await db
      .insert(updates)
      .values({ trainerId, horseId, postedBy: trainerId })
      .returning();
    return update!.id;
  }
  const write = (token: string, body: object, id = updateId) =>
    request(server()).post(`/updates/${id}/comments`).set(as(token)).send(body);
  const comment = async (token: string, body: string) =>
    (await write(token, { body }).expect(201)).body;
  const reply = async (token: string, parentId: string, body: string) =>
    (await write(token, { body, parentId }).expect(201)).body;
  const replies = (token: string, parentId: string, query = '') =>
    request(server())
      .get(`${path()}/${parentId}/replies${query}`)
      .set(as(token));
  const top = (token: string) => request(server()).get(path()).set(as(token));
  const countOf = async (token: string) =>
    (
      await request(server())
        .get(`/updates/${updateId}`)
        .set(as(token))
        .expect(200)
    ).body.commentCount;
  const noticesFor = (profileId: string) =>
    db
      .select()
      .from(notifications)
      .where(eq(notifications.profileId, profileId));

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'replies');
    updateId = await postUpdate(s.accounts.one.id, s.horseOne.id);
    otherUpdateId = await postUpdate(s.accounts.one.id, s.horseOne.id);
  });
  afterAll(() => app.close());

  it('lists top-level comments with their reply count and replies on their own address, oldest first', async () => {
    const parent = await comment(s.token.owner, 'Looks well');
    expect(parent).toMatchObject({ replyCount: 0, body: 'Looks well' });
    const first = await reply(s.token.one, parent.id, '  Thank you  ');
    const second = await reply(s.token.admin, parent.id, 'Well done');
    expect(first).toMatchObject({
      body: 'Thank you',
      author: { id: s.accounts.one.id },
      editedAt: null,
      replyCount: 0,
    });

    const list = (await top(s.token.owner).expect(200)).body;
    expect(list.items).toEqual([
      expect.objectContaining({ id: parent.id, replyCount: 2 }),
    ]);

    const res = (await replies(s.token.owner, parent.id).expect(200)).body;
    expect(res.items.map((r: { id: string }) => r.id)).toEqual([
      first.id,
      second.id,
    ]);
    expect(res.next).toBeNull();

    // Paged like comments: a page, then the cursor of its last item.
    const page = (await replies(s.token.one, parent.id, '?limit=1')).body;
    expect(page.items.map((r: { id: string }) => r.id)).toEqual([first.id]);
    expect(page.next).toBe(first.id);
    const next = (
      await replies(s.token.one, parent.id, `?limit=1&after=${page.next}`)
    ).body;
    expect(next).toEqual({
      items: [expect.objectContaining({ id: second.id })],
      next: null,
    });
  });

  it('allows no reply to a reply, and no reply to anything that is not a visible top-level comment of that update', async () => {
    const parent = await comment(s.token.owner, 'Parent');
    const child = await reply(s.token.one, parent.id, 'Child');
    await write(s.token.owner, { body: 'Deeper', parentId: child.id }).expect(
      400,
    );
    await replies(s.token.owner, child.id).expect(404);

    const unknown = '0197c8a0-0000-7000-8000-000000000000';
    await write(s.token.owner, { body: 'x', parentId: unknown }).expect(404);
    await write(s.token.owner, { body: 'x', parentId: 'nope' }).expect(400);
    // A comment of another update is not a parent here.
    const elsewhere = (
      await write(s.token.owner, { body: 'Elsewhere' }, otherUpdateId).expect(
        201,
      )
    ).body;
    await write(s.token.owner, { body: 'x', parentId: elsewhere.id }).expect(
      404,
    );
    await replies(s.token.owner, elsewhere.id).expect(404);

    // Someone who cannot see the update cannot reply or read replies.
    await write(s.token.two, { body: 'x', parentId: parent.id }).expect(404);
    await replies(s.token.two, parent.id).expect(404);
    await request(server()).get(`${path()}/${parent.id}/replies`).expect(401);
  });

  it('keeps the same text rules as comments', async () => {
    const parent = await comment(s.token.owner, 'Text rules');
    for (const body of ['   ', '', 'x'.repeat(501)])
      await write(s.token.one, { body, parentId: parent.id }).expect(400);
    await write(s.token.one, {
      body: 'x'.repeat(500),
      parentId: parent.id,
    }).expect(201);
  });

  it('refuses a reply with a blocked word and saves nothing (decision 0116)', async () => {
    const parent = await comment(s.token.admin, 'Word rules');
    const res = await write(s.token.admin, {
      body: 'What a shitty answer',
      parentId: parent.id,
    }).expect(400);
    expect(res.body.errorCode).toBe('words_not_allowed');
    expect(
      (await replies(s.token.owner, parent.id).expect(200)).body.items,
    ).toEqual([]);
  });

  it('counts replies in the number on the update, and drops them with their comment', async () => {
    const before = await countOf(s.token.owner);
    const parent = await comment(s.token.owner, 'Count me');
    const a = await reply(s.token.one, parent.id, 'One');
    await reply(s.token.admin, parent.id, 'Two');
    expect(await countOf(s.token.owner)).toBe(before + 3);

    // A removed reply stops counting, and the comment's own count follows.
    await request(server())
      .delete(`${path()}/${a.id}`)
      .set(as(s.token.one))
      .expect(204);
    expect(await countOf(s.token.owner)).toBe(before + 2);
    expect(
      (await top(s.token.owner).expect(200)).body.items.find(
        (c: { id: string }) => c.id === parent.id,
      ).replyCount,
    ).toBe(1);

    // Removing the comment takes its replies out of every read ...
    await request(server())
      .delete(`${path()}/${parent.id}`)
      .set(as(s.token.owner))
      .expect(204);
    expect(await countOf(s.token.owner)).toBe(before);
    await replies(s.token.owner, parent.id).expect(404);

    // ... and the admin's restore brings the reply that was still there back, not the one removed alone.
    await request(server())
      .post(`${path()}/${parent.id}/restore`)
      .set(as(s.token.admin))
      .expect(204);
    expect(await countOf(s.token.owner)).toBe(before + 2);
    const back = (await replies(s.token.owner, parent.id).expect(200)).body;
    expect(back.items.map((r: { body: string }) => r.body)).toEqual(['Two']);
  });

  it('hides replies from the single reads of a reply whose comment was removed, and from reports', async () => {
    const parent = await comment(s.token.owner, 'Soon gone');
    const child = await reply(s.token.one, parent.id, 'Orphan for now');
    await request(server())
      .delete(`${path()}/${parent.id}`)
      .set(as(s.token.admin))
      .expect(204);
    await request(server())
      .patch(`${path()}/${child.id}`)
      .set(as(s.token.one))
      .send({ body: 'Edited' })
      .expect(404);
    await request(server())
      .delete(`${path()}/${child.id}`)
      .set(as(s.token.one))
      .expect(404);
    await request(server())
      .post('/reports')
      .set(as(s.token.owner))
      .send({ kind: 'comment', id: child.id, reason: 'spam' })
      .expect(404);
  });

  it('lets the author edit a reply, the author or admin remove it, and nobody else (decision 2, issue #287)', async () => {
    const parent = await comment(s.token.owner, 'Edit rules');
    const child = await reply(s.token.one, parent.id, 'Lokos well');
    const edit = (token: string, body: object) =>
      request(server())
        .patch(`${path()}/${child.id}`)
        .set(as(token))
        .send(body);

    const edited = (await edit(s.token.one, { body: 'Looks well' }).expect(200))
      .body;
    expect(edited).toMatchObject({
      id: child.id,
      body: 'Looks well',
      editedAt: expect.any(String),
    });
    // An edit never moves a reply to another comment.
    const other = await comment(s.token.owner, 'Another parent');
    await edit(s.token.one, { body: 'Looks well', parentId: other.id }).expect(
      200,
    );
    expect(
      (await replies(s.token.owner, other.id).expect(200)).body.items,
    ).toEqual([]);
    expect(
      (await replies(s.token.owner, parent.id).expect(200)).body.items,
    ).toEqual([
      expect.objectContaining({ id: child.id, editedAt: edited.editedAt }),
    ]);

    await edit(s.token.owner, { body: 'Changed' }).expect(403);
    await edit(s.token.admin, { body: 'Changed' }).expect(403);
    await edit(s.token.one, { body: 'x'.repeat(501) }).expect(400);

    const del = (token: string) =>
      request(server()).delete(`${path()}/${child.id}`).set(as(token));
    await del(s.token.owner).expect(403);
    await del(s.token.admin).expect(204);
    await del(s.token.admin).expect(404);
  });

  // How many new notices each person got while `act` ran, and the newest of them.
  async function noticesDuring(act: () => Promise<unknown>) {
    const people = [s.accounts.one, s.accounts.owner, s.accounts.admin];
    const before = await Promise.all(people.map((p) => noticesFor(p.id)));
    await act();
    const [one, owner, admin] = await Promise.all(
      people.map(async (p, i) =>
        (await noticesFor(p.id)).slice(before[i]!.length),
      ),
    );
    return { one: one!, owner: owner!, admin: admin! };
  }

  it('tells the writer of the comment and the trainer who posted, once each, and never the person replying (R10)', async () => {
    const parent = await comment(s.token.owner, 'Tell me');
    const got = await noticesDuring(() =>
      reply(s.token.admin, parent.id, 'Thank you'),
    );
    expect(got.owner).toEqual([
      expect.objectContaining({
        kind: 'newReply',
        updateId,
        actorId: s.accounts.admin.id,
        readAt: null,
      }),
    ]);
    expect(got.one).toEqual([
      expect.objectContaining({ kind: 'newReply', updateId }),
    ]);
    expect(got.admin).toEqual([]);

    const list = (
      await request(server()).get('/notifications').set(as(s.token.owner))
    ).body;
    expect(list.items[0]).toMatchObject({
      kind: 'newReply',
      actor: { id: s.accounts.admin.id },
      update: { id: updateId },
    });
  });

  it('sends one notice, not two, when the poster wrote the comment answered', async () => {
    const parent = await comment(s.token.one, 'From the trainer');
    const got = await noticesDuring(() =>
      reply(s.token.owner, parent.id, 'Question'),
    );
    expect(got.one).toHaveLength(1);
    expect(got.owner).toEqual([]);
  });

  it('tells only the writer when the poster replies to someone else, and only the poster when the writer replies to themselves', async () => {
    const parent = await comment(s.token.owner, 'Owner words');
    const byPoster = await noticesDuring(() =>
      reply(s.token.one, parent.id, 'Answer'),
    );
    expect(byPoster.owner).toHaveLength(1);
    expect(byPoster.one).toEqual([]);
    const byWriter = await noticesDuring(() =>
      reply(s.token.owner, parent.id, 'Replying to myself'),
    );
    expect(byWriter.owner).toEqual([]);
    expect(byWriter.one).toHaveLength(1);
  });

  it('tells nobody about a reply to a comment that is removed', async () => {
    const parent = await comment(s.token.owner, 'Removed soon');
    await request(server())
      .delete(`${path()}/${parent.id}`)
      .set(as(s.token.owner))
      .expect(204);
    const got = await noticesDuring(() =>
      db.transaction((tx) =>
        notifyReplyRecipients(tx, updateId, parent.id, s.accounts.admin.id),
      ),
    );
    expect(got).toEqual({ one: [], owner: [], admin: [] });
  });

  it('tells nobody when the writer of the comment has been removed', async () => {
    const [gone] = await db
      .insert(profiles)
      .values({
        cognitoId: 'replies-gone',
        email: 'replies-gone@example.com',
        fullName: 'Replies Gone',
        role: 'owner',
        status: 'removed',
      })
      .returning();
    const [old] = await db
      .insert(updateComments)
      .values({ updateId, profileId: gone!.id, body: 'Old' })
      .returning();
    const got = await noticesDuring(() =>
      write(s.token.owner, { body: 'Hello', parentId: old!.id }).expect(201),
    );
    expect(await noticesFor(gone!.id)).toEqual([]);
    // The poster is still told.
    expect(got.one).toHaveLength(1);
  });

  it("lets an owner report someone else's reply, and never their own", async () => {
    const parent = await comment(s.token.owner, 'Report rules');
    const child = await reply(s.token.one, parent.id, 'A reply');
    await request(server())
      .post('/reports')
      .set(as(s.token.owner))
      .send({ kind: 'comment', id: child.id, reason: 'abuse' })
      .expect(201);
    const [saved] = await db
      .select()
      .from(reports)
      .where(and(eq(reports.commentId, child.id)));
    expect(saved).toMatchObject({
      kind: 'comment',
      reporterId: s.accounts.owner.id,
    });
    await request(server())
      .post('/reports')
      .set(as(s.token.one))
      .send({ kind: 'comment', id: child.id, reason: 'abuse' })
      .expect(403);
  });
});
