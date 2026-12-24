import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { eq, sql } from 'drizzle-orm';
import type { Database } from '../src/database/database.js';
import {
  updateComments,
  updateLikes,
  updates,
  updateMedia,
} from '../src/database/schema/index.js';
import {
  SAMPLE_CLIPS,
  samplePosterKey,
  sampleVideoKey,
} from '../src/updates/sample-clips.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

// The exact answer the app recognises (decision 0116).
const WORDS_NOT_ALLOWED = {
  statusCode: 400,
  error: 'Bad Request',
  message: 'Some words are not allowed. Change them and try again.',
  errorCode: 'words_not_allowed',
  fields: ['body'],
};

describe('Updates (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  let updateId: string;
  const server = () => app.getHttpServer();

  // Posting needs the file storage (S3), so the test writes the update straight into the database.
  async function postUpdate() {
    const [update] = await db
      .insert(updates)
      .values({
        trainerId: s.accounts.one.id,
        horseId: s.horseOne.id,
        postedBy: s.accounts.one.id,
      })
      .returning();
    await db.insert(updateMedia).values([
      {
        updateId: update!.id,
        position: 1,
        mediaKey: `test/${update!.id}.mp4`,
        seconds: 12,
        status: 'ready',
      },
      {
        updateId: update!.id,
        position: 2,
        mediaKey: `test/${update!.id}-2.mp4`,
        status: 'uploading',
      },
    ]);
    return update!.id;
  }

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'updates');
    updateId = await postUpdate();
  });
  afterAll(() => app.close());

  it("hides another trainer's update, and shows owners every update with its ready files (R3)", async () => {
    const other = await request(server())
      .get('/updates')
      .set(as(s.token.two))
      .expect(200);
    expect(other.body.items).toEqual([]);
    await request(server())
      .get(`/updates/${updateId}`)
      .set(as(s.token.two))
      .expect(404);

    const res = await request(server())
      .get(`/updates/${updateId}`)
      .set(as(s.token.owner))
      .expect(200);
    expect(res.body).toMatchObject({
      id: updateId,
      trainer: { id: s.accounts.one.id },
      horse: { id: s.horseOne.id },
      likeCount: 0,
      commentCount: 0,
      likedByMe: false,
      seenByMe: false,
    });
    expect(res.body.media).toEqual([
      {
        id: expect.any(String),
        kind: 'video',
        position: 1,
        seconds: 12,
        url: null,
        posterUrl: null,
      },
    ]);
  });

  it('sends a play link and a still for a test clip, never the stored file name', async () => {
    const [clip] = SAMPLE_CLIPS;
    const [update] = await db
      .insert(updates)
      .values({
        trainerId: s.accounts.one.id,
        horseId: s.horseOne.id,
        postedBy: s.accounts.one.id,
      })
      .returning();
    await db.insert(updateMedia).values({
      updateId: update!.id,
      position: 1,
      mediaKey: sampleVideoKey(clip.clip),
      posterKey: samplePosterKey(clip.clip),
      seconds: clip.seconds,
      status: 'ready',
    });
    try {
      const one = await request(server())
        .get(`/updates/${update!.id}`)
        .set(as(s.token.owner))
        .expect(200);
      expect(one.body.media).toEqual([
        {
          id: expect.any(String),
          kind: 'video',
          position: 1,
          seconds: clip.seconds,
          url: clip.url,
          posterUrl: clip.posterUrl,
        },
      ]);

      const feed = await request(server())
        .get('/updates')
        .set(as(s.token.owner))
        .expect(200);
      const inFeed = feed.body.items.find(
        (item: { id: string }) => item.id === update!.id,
      );
      expect(inFeed.media[0]).toMatchObject({
        url: clip.url,
        posterUrl: clip.posterUrl,
      });
      expect(JSON.stringify(feed.body)).not.toMatch(
        /mediaKey|posterKey|sample:/,
      );
      expect(JSON.stringify(one.body)).not.toMatch(
        /mediaKey|posterKey|sample:/,
      );
    } finally {
      // Other tests count the updates in the feed, and the seed test looks for this clip.
      await db.delete(updates).where(eq(updates.id, update!.id));
    }
  });

  it('counts one like per person, and a second tap takes it back (R6)', async () => {
    const like = () =>
      request(server()).put(`/updates/${updateId}/like`).set(as(s.token.owner));
    await like().expect(204);
    await like().expect(204);
    let res = await request(server())
      .get(`/updates/${updateId}`)
      .set(as(s.token.owner));
    expect(res.body).toMatchObject({ likeCount: 1, likedByMe: true });

    await request(server())
      .delete(`/updates/${updateId}/like`)
      .set(as(s.token.owner))
      .expect(204);
    res = await request(server())
      .get(`/updates/${updateId}`)
      .set(as(s.token.owner));
    expect(res.body).toMatchObject({ likeCount: 0, likedByMe: false });
  });

  it('keeps comments trimmed and within 500 characters, with their author (R6)', async () => {
    const comments = `/updates/${updateId}/comments`;
    const res = await request(server())
      .post(comments)
      .set(as(s.token.owner))
      .send({ body: '  Looks well  ' })
      .expect(201);
    expect(res.body).toMatchObject({
      body: 'Looks well',
      author: { id: s.accounts.owner.id },
    });
    await request(server())
      .post(comments)
      .set(as(s.token.owner))
      .send({ body: '   ' })
      .expect(400);
    await request(server())
      .post(comments)
      .set(as(s.token.owner))
      .send({ body: 'x'.repeat(501) })
      .expect(400);
    await request(server())
      .post(comments)
      .set(as(s.token.two))
      .send({ body: 'Hidden' })
      .expect(404);

    const list = await request(server())
      .get(comments)
      .set(as(s.token.one))
      .expect(200);
    expect(list.body.items.map((c: { body: string }) => c.body)).toEqual([
      'Looks well',
    ]);
  });

  it("names each writer's role, so the app can tell the admin's comment, and never an email", async () => {
    const comments = `/updates/${updateId}/comments`;
    for (const [token, body] of [
      [s.token.owner, 'From an owner'],
      [s.token.admin, 'From the admin'],
    ] as const)
      await request(server()).post(comments).set(as(token)).send({ body });
    const list = await request(server())
      .get(comments)
      .set(as(s.token.one))
      .expect(200);
    const byBody = new Map(
      list.body.items.map((c: { body: string; author: object }) => [
        c.body,
        c.author,
      ]),
    );
    expect(byBody.get('From an owner')).toMatchObject({ role: 'owner' });
    expect(byBody.get('From the admin')).toMatchObject({
      role: 'system_admin',
    });
    expect(JSON.stringify(list.body)).not.toContain('@');
  });

  it('lets a member remove their own comment and the admin any comment, never others (decision 2)', async () => {
    const comments = `/updates/${updateId}/comments`;
    const { body: first } = await request(server())
      .post(comments)
      .set(as(s.token.owner))
      .send({ body: 'First' });
    const { body: second } = await request(server())
      .post(comments)
      .set(as(s.token.owner))
      .send({ body: 'Second' });
    await request(server())
      .delete(`${comments}/${first.id}`)
      .set(as(s.token.one))
      .expect(403);
    await request(server())
      .delete(`${comments}/${first.id}`)
      .set(as(s.token.owner))
      .expect(204);
    await request(server())
      .delete(`${comments}/${second.id}`)
      .set(as(s.token.admin))
      .expect(204);
    await request(server())
      .delete(`${comments}/${second.id}`)
      .set(as(s.token.admin))
      .expect(404);
  });

  it("never lets a member remove another member's comment (decision 2)", async () => {
    const comments = `/updates/${updateId}/comments`;
    const { body: trainers } = await request(server())
      .post(comments)
      .set(as(s.token.one))
      .send({ body: 'Trainer note' })
      .expect(201);
    await request(server())
      .delete(`${comments}/${trainers.id}`)
      .set(as(s.token.owner))
      .expect(403);
    await request(server())
      .delete(`${comments}/${trainers.id}`)
      .set(as(s.token.admin))
      .expect(204);
  });

  it('lets only the author edit their comment, with the same rules, and shows "Edited" to everyone (issue #287)', async () => {
    const comments = `/updates/${updateId}/comments`;
    const { body: comment } = await request(server())
      .post(comments)
      .set(as(s.token.owner))
      .send({ body: 'Lokos well' })
      .expect(201);
    expect(comment.editedAt).toBeNull();
    const { body: untouched } = await request(server())
      .post(comments)
      .set(as(s.token.owner))
      .send({ body: 'Not edited' })
      .expect(201);
    const edit = (id: string, token: string | null, body: unknown) => {
      const req = request(server()).patch(`${comments}/${id}`);
      if (token) req.set(as(token));
      return req.send(body as object);
    };

    const edited = await edit(comment.id, s.token.owner, {
      body: '  Looks well  ',
    }).expect(200);
    expect(edited.body).toMatchObject({
      id: comment.id,
      body: 'Looks well',
      createdAt: comment.createdAt,
      editedAt: expect.any(String),
      author: { id: s.accounts.owner.id },
    });

    // The same words again change nothing, so the time of the real edit stays.
    const same = await edit(comment.id, s.token.owner, {
      body: 'Looks well',
    }).expect(200);
    expect(same.body.editedAt).toBe(edited.body.editedAt);

    await edit(comment.id, s.token.one, { body: 'Changed' }).expect(403);
    await edit(comment.id, s.token.admin, { body: 'Changed' }).expect(403);
    await edit(comment.id, s.token.two, { body: 'Changed' }).expect(404);
    await edit(comment.id, null, { body: 'Changed' }).expect(401);
    for (const bad of [
      { body: '   ' },
      { body: 'x'.repeat(501) },
      {},
      { body: null },
    ])
      await edit(comment.id, s.token.owner, bad).expect(400);

    const list = await request(server())
      .get(comments)
      .set(as(s.token.one))
      .expect(200);
    const shown = list.body.items.filter((c: { id: string }) =>
      [comment.id, untouched.id].includes(c.id),
    );
    expect(shown).toEqual([
      expect.objectContaining({
        id: comment.id,
        body: 'Looks well',
        editedAt: edited.body.editedAt,
      }),
      expect.objectContaining({ id: untouched.id, editedAt: null }),
    ]);

    await request(server())
      .delete(`${comments}/${comment.id}`)
      .set(as(s.token.owner))
      .expect(204);
    await edit(comment.id, s.token.owner, { body: 'Back again' }).expect(404);
  });

  it('saves a comment sent twice with the same client id once, and tells the trainer once', async () => {
    const comments = `/updates/${updateId}/comments`;
    const clientId = '0193b6a2-7c1e-7d3a-9f00-aaaaaaaaaaaa';
    const send = () =>
      request(server())
        .post(comments)
        .set(as(s.token.owner))
        .send({ body: 'Once only', clientId });
    const first = await send().expect(201);
    const again = await send().expect(201);
    expect(again.body.id).toBe(first.body.id);
    const list = await request(server())
      .get(comments)
      .query({ limit: 50 })
      .set(as(s.token.owner));
    expect(
      list.body.items.filter((c: { body: string }) => c.body === 'Once only'),
    ).toHaveLength(1);
    // The id belongs to one post: using it on another update is refused.
    const other = await postUpdate();
    try {
      await request(server())
        .post(`/updates/${other}/comments`)
        .set(as(s.token.owner))
        .send({ body: 'Elsewhere', clientId })
        .expect(409);
    } finally {
      await db.delete(updates).where(eq(updates.id, other));
    }
  });

  it('keeps a removed comment removed when the phone sends it again', async () => {
    const comments = `/updates/${updateId}/comments`;
    const send = () =>
      request(server()).post(comments).set(as(s.token.owner)).send({
        body: 'Sent and removed',
        clientId: '0193b6a2-7c1e-7d3a-9f00-cccccccccccc',
      });
    const { body: comment } = await send().expect(201);
    await request(server())
      .delete(`${comments}/${comment.id}`)
      .set(as(s.token.owner))
      .expect(204);
    await send().expect(404);
  });

  it('refuses a comment with a NUL character instead of failing in the database', async () => {
    await request(server())
      .post(`/updates/${updateId}/comments`)
      .set(as(s.token.owner))
      .send({ body: 'Bad\u0000text' })
      .expect(400);
  });

  it('refuses a blocked word in a new or edited comment, for every role, and saves nothing (decision 0116)', async () => {
    const comments = `/updates/${updateId}/comments`;
    const saved = () =>
      db
        .select({ id: updateComments.id, body: updateComments.body })
        .from(updateComments)
        .where(eq(updateComments.updateId, updateId))
        .orderBy(updateComments.id);
    const { body: mine } = await request(server())
      .post(comments)
      .set(as(s.token.owner))
      .send({ body: 'The filly from Scunthorpe' })
      .expect(201);
    const before = await saved();
    for (const [token, body] of [
      [s.token.owner, 'What a $hitty ride'],
      [s.token.one, 'fuuuck'],
      [s.token.admin, 'يا شَرموطة'],
    ] as const) {
      const res = await request(server())
        .post(comments)
        .set(as(token))
        .send({ body })
        .expect(400);
      expect(res.body).toEqual(WORDS_NOT_ALLOWED);
    }
    const edited = await request(server())
      .patch(`${comments}/${mine.id}`)
      .set(as(s.token.owner))
      .send({ body: 'What a shitty ride' })
      .expect(400);
    expect(edited.body).toEqual(WORDS_NOT_ALLOWED);
    expect(await saved()).toEqual(before);

    // Someone who cannot see the update still learns nothing from the answer.
    await request(server())
      .post(comments)
      .set(as(s.token.two))
      .send({ body: 'fuck' })
      .expect(404);
  });

  it('counts only owners and the admin in "Seen by", shown only to the trainer who posted (R5)', async () => {
    const views = `/updates/${updateId}/views`;
    await request(server()).post(views).set(as(s.token.one)).expect(204);
    await request(server()).post(views).set(as(s.token.owner)).expect(204);
    await request(server()).post(views).set(as(s.token.owner)).expect(204);

    const seen = await request(server())
      .get(views)
      .set(as(s.token.one))
      .expect(200);
    expect(seen.body.items.map((v: { id: string }) => v.id)).toEqual([
      s.accounts.owner.id,
    ]);
    await request(server()).get(views).set(as(s.token.owner)).expect(403);
    await request(server()).get(views).set(as(s.token.two)).expect(404);
  });

  it('pages "Seen by" with a next cursor', async () => {
    const views = `/updates/${updateId}/views`;
    await request(server()).post(views).set(as(s.token.admin)).expect(204);
    await request(server()).post(views).set(as(s.token.owner)).expect(204);
    const first = await request(server())
      .get(views)
      .query({ limit: 1 })
      .set(as(s.token.one))
      .expect(200);
    expect(first.body.items).toHaveLength(1);
    expect(first.body.next).toMatch(/^\d{4}-.*Z_[0-9a-f-]{36}$/);
    const second = await request(server())
      .get(views)
      .query({ limit: 1, after: first.body.next })
      .set(as(s.token.one))
      .expect(200);
    expect(second.body.items).toHaveLength(1);
    expect(second.body.items[0].id).not.toBe(first.body.items[0].id);
    const all = await request(server()).get(views).set(as(s.token.one));
    expect(all.body.items.length).toBeGreaterThanOrEqual(2);
    expect(all.body.next).toBeNull();
  });

  it('says whether each person has seen the update, in the feed and on its own page (R5)', async () => {
    const seen = await postUpdate();
    const seenByMe = async (token: string) => {
      const one = await request(server())
        .get(`/updates/${seen}`)
        .set(as(token))
        .expect(200);
      const feed = await request(server())
        .get('/updates')
        .query({ trainerId: s.accounts.one.id, limit: 50 })
        .set(as(token))
        .expect(200);
      const inFeed = feed.body.items.find((u: { id: string }) => u.id === seen);
      // The feed and the update's own page must always agree.
      expect(inFeed.seenByMe).toBe(one.body.seenByMe);
      return one.body.seenByMe as boolean;
    };
    try {
      expect(await seenByMe(s.token.owner)).toBe(false);

      await request(server())
        .post(`/updates/${seen}/views`)
        .set(as(s.token.owner))
        .expect(204);
      expect(await seenByMe(s.token.owner)).toBe(true);
      // Each person's own: the owner watching does not count for the admin.
      expect(await seenByMe(s.token.admin)).toBe(false);

      // A trainer's watch is never stored (R5), so it stays false for them.
      await request(server())
        .post(`/updates/${seen}/views`)
        .set(as(s.token.one))
        .expect(204);
      expect(await seenByMe(s.token.one)).toBe(false);
    } finally {
      // Other tests count trainer one's updates in the feed.
      await db.delete(updates).where(eq(updates.id, seen));
    }
  });

  describe('who liked an update (R6)', () => {
    const likes = (id: string) => `/updates/${id}/likes`;
    let liked: string;

    beforeAll(async () => {
      liked = await postUpdate();
    });
    // Other tests count trainer one's updates in the feed.
    afterAll(() => db.delete(updates).where(eq(updates.id, liked)));

    it('shows owners and the trainer who posted each person who liked, newest first, with name, role and photo link only', async () => {
      for (const token of [s.token.owner, s.token.admin])
        await request(server())
          .put(`/updates/${liked}/like`)
          .set(as(token))
          .expect(204);

      for (const token of [s.token.owner, s.token.admin, s.token.one]) {
        const res = await request(server())
          .get(likes(liked))
          .set(as(token))
          .expect(200);
        expect(res.body.next).toBeNull();
        expect(res.body.items).toHaveLength(2);
        expect(
          new Set(res.body.items.map((l: { id: string }) => l.id)),
        ).toEqual(new Set([s.accounts.owner.id, s.accounts.admin.id]));
        for (const liker of res.body.items)
          expect(Object.keys(liker).sort()).toEqual([
            'fullName',
            'id',
            'likedAt',
            'photoUrl',
            'role',
          ]);
        expect(res.body.items).toContainEqual({
          id: s.accounts.admin.id,
          fullName: s.accounts.admin.fullName,
          role: 'system_admin',
          photoUrl: null,
          likedAt: expect.any(String),
        });
      }
    });

    it('is not found for another trainer, an unknown update, and refuses a bad id or cursor (R3)', async () => {
      await request(server())
        .get(likes(liked))
        .set(as(s.token.two))
        .expect(404);
      await request(server())
        .get(likes('0193b6a2-7c1e-7d3a-9f00-1a2b3c4d5e6f'))
        .set(as(s.token.owner))
        .expect(404);
      await request(server())
        .get(likes('not-a-uuid'))
        .set(as(s.token.owner))
        .expect(400);
      await request(server())
        .get(likes(liked))
        .query({ after: s.accounts.owner.id })
        .set(as(s.token.owner))
        .expect(400);
      await request(server()).get(likes(liked)).expect(401);
    });

    it('pages newest first, and a like taken back between pages skips no one', async () => {
      await db.delete(updateLikes).where(eq(updateLikes.updateId, liked));
      // Two likes in the same millisecond: the order then follows the account id, the same as the cursor.
      await db.insert(updateLikes).values([
        {
          updateId: liked,
          profileId: s.accounts.owner.id,
          createdAt: sql`'2026-12-16T10:00:00.123400Z'::timestamptz`,
        },
        {
          updateId: liked,
          profileId: s.accounts.admin.id,
          createdAt: sql`'2026-12-16T10:00:00.123900Z'::timestamptz`,
        },
        {
          updateId: liked,
          profileId: s.accounts.one.id,
          createdAt: new Date('2026-12-16T09:00:00.000Z'),
        },
      ]);
      const sameTime = [s.accounts.owner.id, s.accounts.admin.id]
        .sort()
        .reverse();

      const first = await request(server())
        .get(likes(liked))
        .query({ limit: 1 })
        .set(as(s.token.owner))
        .expect(200);
      expect(first.body.items.map((l: { id: string }) => l.id)).toEqual([
        sameTime[0],
      ]);
      expect(first.body.items[0].likedAt).toBe('2026-12-16T10:00:00.123Z');
      expect(first.body.next).toBe(`2026-12-16T10:00:00.123Z_${sameTime[0]}`);

      // The person the cursor points at takes their like back before the next page.
      await db
        .delete(updateLikes)
        .where(
          sql`${updateLikes.updateId} = ${liked} and ${updateLikes.profileId} = ${sameTime[0]}`,
        );
      const rest = await request(server())
        .get(likes(liked))
        .query({ limit: 2, after: first.body.next })
        .set(as(s.token.owner))
        .expect(200);
      expect(rest.body.items.map((l: { id: string }) => l.id)).toEqual([
        sameTime[1],
        s.accounts.one.id,
      ]);
      expect(rest.body.next).toBeNull();
    });

    it('is not found once the update is removed', async () => {
      await request(server())
        .delete(`/updates/${liked}`)
        .set(as(s.token.one))
        .expect(204);
      await request(server())
        .get(likes(liked))
        .set(as(s.token.owner))
        .expect(404);
    });
  });

  it('lets the trainer remove their own update and the admin any update, never owners (decision 2)', async () => {
    await request(server())
      .delete(`/updates/${updateId}`)
      .set(as(s.token.owner))
      .expect(403);
    await request(server())
      .delete(`/updates/${updateId}`)
      .set(as(s.token.two))
      .expect(404);
    await request(server())
      .delete(`/updates/${updateId}`)
      .set(as(s.token.one))
      .expect(204);
    await request(server())
      .get(`/updates/${updateId}`)
      .set(as(s.token.owner))
      .expect(404);

    const another = await postUpdate();
    await request(server())
      .delete(`/updates/${another}`)
      .set(as(s.token.admin))
      .expect(204);
  });

  it('pages the feed newest first', async () => {
    // The trainer sees only their own updates, so other test files' updates never land on these pages (R3).
    // Sorted, because the feed follows the ids, not the order the rows were written.
    const ids = [
      await postUpdate(),
      await postUpdate(),
      await postUpdate(),
    ].sort();
    const first = await request(server())
      .get('/updates?limit=2')
      .set(as(s.token.one))
      .expect(200);
    expect(first.body.items.map((u: { id: string }) => u.id)).toEqual([
      ids[2],
      ids[1],
    ]);
    const rest = await request(server())
      .get('/updates')
      .query({ limit: 2, after: first.body.next })
      .set(as(s.token.one))
      .expect(200);
    expect(rest.body.items.map((u: { id: string }) => u.id)).toEqual([ids[0]]);
  });

  it("shows one trainer's updates with trainerId, and never another trainer's to a trainer (R3)", async () => {
    const oneUpdate = await postUpdate();
    const [twoUpdate] = await db
      .insert(updates)
      .values({
        trainerId: s.accounts.two.id,
        horseId: s.horseTwo.id,
        postedBy: s.accounts.two.id,
      })
      .returning();
    const feed = async (token: string, trainerId: string) => {
      const res = await request(server())
        .get('/updates')
        .query({ trainerId, limit: 50 })
        .set(as(token))
        .expect(200);
      return res.body.items as { id: string; trainer: { id: string } }[];
    };
    try {
      for (const token of [s.token.owner, s.token.admin]) {
        const ones = await feed(token, s.accounts.one.id);
        expect(ones.map((u) => u.id)).toContain(oneUpdate);
        expect(ones.every((u) => u.trainer.id === s.accounts.one.id)).toBe(
          true,
        );
        const twos = await feed(token, s.accounts.two.id);
        expect(twos.map((u) => u.id)).toEqual([twoUpdate!.id]);
      }

      const own = await feed(s.token.one, s.accounts.one.id);
      expect(own.map((u) => u.id)).toContain(oneUpdate);
      expect(await feed(s.token.one, s.accounts.two.id)).toEqual([]);
      expect(
        await feed(s.token.owner, '0193b6a2-7c1e-7d3a-9f00-1a2b3c4d5e6f'),
      ).toEqual([]);

      await request(server())
        .get('/updates')
        .query({ trainerId: 'karl-burke' })
        .set(as(s.token.owner))
        .expect(400);
    } finally {
      await db.delete(updates).where(eq(updates.id, twoUpdate!.id));
    }
  });
});
