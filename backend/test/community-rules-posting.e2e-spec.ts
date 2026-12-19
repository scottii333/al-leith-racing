import type { INestApplication } from '@nestjs/common';
import { and, eq, isNull } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  horses,
  profiles,
  raceEntries,
  updateComments,
  updates,
  updateMedia,
} from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';

// Lets one test raise the current rules version, as a new release of the rules would.
const rules = vi.hoisted(() => ({ current: 1 }));
vi.mock('../src/profiles/community-rules.js', async (original) => ({
  ...(await original<object>()),
  get COMMUNITY_RULES_VERSION() {
    return rules.current;
  },
}));

// The exact answer the app recognises (decision 0076).
const NOT_AGREED = {
  statusCode: 403,
  error: 'Forbidden',
  message: 'Agree to the community rules first',
  errorCode: 'community_rules_not_agreed',
};

describe('Community rules before posting (e2e, decision 0076)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  let updateId: string;
  const server = () => app.getHttpServer();
  const comments = () => `/updates/${updateId}/comments`;

  // The trainer who posted, an owner and the system admin all see the update, so each role is tried.
  const roles = () =>
    [
      ['trainer', s.token.one, s.accounts.one.id],
      ['owner', s.token.owner, s.accounts.owner.id],
      ['system admin', s.token.admin, s.accounts.admin.id],
    ] as const;

  const forget = (id: string) =>
    db
      .update(profiles)
      .set({ rulesAcceptedAt: null, rulesVersion: null })
      .where(eq(profiles.id, id));
  const agree = (token: string) =>
    request(server())
      .post('/me/community-rules')
      .set(as(token))
      .send({ version: rules.current })
      .expect(200);
  const comment = (token: string, body = 'Looks well') =>
    request(server()).post(comments()).set(as(token)).send({ body });
  const edit = (token: string, id: string, body = 'Changed') =>
    request(server())
      .patch(`${comments()}/${id}`)
      .set(as(token))
      .send({ body });
  // Written straight into the database, so a member who has not agreed still has a comment to edit or remove.
  const savedComment = async (profileId: string, body = 'Saved before') => {
    const [row] = await db
      .insert(updateComments)
      .values({ updateId, profileId, body })
      .returning();
    return row!;
  };
  const liveComments = async () =>
    db
      .select({ id: updateComments.id, body: updateComments.body })
      .from(updateComments)
      .where(
        and(
          eq(updateComments.updateId, updateId),
          isNull(updateComments.deletedAt),
        ),
      );
  // Posting needs the file storage (S3), so the test writes the update straight into the database.
  const postUpdate = async () => {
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
      mediaKey: `test/${update!.id}.mp4`,
      seconds: 10,
      status: 'ready',
    });
    return update!.id;
  };

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'rulespost', { rulesAgreed: false });
    updateId = await postUpdate();
  });
  afterAll(() => app.close());

  it('refuses commenting and editing a comment for every role that has not agreed, and saves nothing', async () => {
    for (const [, token, id] of roles()) {
      const own = await savedComment(id);
      const before = await liveComments();

      const posted = await comment(token).expect(403);
      expect(posted.body).toEqual(NOT_AGREED);
      const edited = await edit(token, own.id).expect(403);
      expect(edited.body).toEqual(NOT_AGREED);

      expect(await liveComments()).toEqual(before);
    }
  });

  it('refuses a reply for every role that has not agreed, and saves nothing (decision 0086)', async () => {
    const parent = await savedComment(s.accounts.owner.id, 'Parent');
    for (const [, token] of roles()) {
      const res = await request(server())
        .post(comments())
        .set(as(token))
        .send({ body: 'Reply', parentId: parent.id })
        .expect(403);
      expect(res.body).toEqual(NOT_AGREED);
    }
    const replies = await db
      .select({ id: updateComments.id })
      .from(updateComments)
      .where(eq(updateComments.parentId, parent.id));
    expect(replies).toEqual([]);
  });

  it('refuses before reading the body, so a broken body gets the same answer', async () => {
    const res = await request(server())
      .post(comments())
      .set(as(s.token.owner))
      .send({})
      .expect(403);
    expect(res.body).toEqual(NOT_AGREED);
  });

  it('lets every role comment and edit once they agree', async () => {
    for (const [, token, id] of roles()) {
      await agree(token);
      const { body: created } = await comment(token, 'Agreed now').expect(201);
      expect(created).toMatchObject({ body: 'Agreed now', author: { id } });
      const { body: changed } = await edit(token, created.id).expect(200);
      expect(changed).toMatchObject({ id: created.id, body: 'Changed' });
    }
  });

  it('refuses again when the rules change, until the member agrees to the new ones', async () => {
    rules.current = 2;
    try {
      for (const [, token, id] of roles()) {
        const own = await savedComment(id);
        expect((await comment(token).expect(403)).body).toEqual(NOT_AGREED);
        expect((await edit(token, own.id).expect(403)).body).toEqual(
          NOT_AGREED,
        );
        await agree(token);
        await comment(token).expect(201);
        await edit(token, own.id).expect(200);
      }
      // Races follow the same version: the trainer above has just agreed to version 2.
      rules.current = 3;
      const race = await request(server())
        .post('/race-entries')
        .set(as(s.token.one))
        .send({
          horseId: s.horseOne.id,
          raceName: 'Newer Rules Stakes',
          racecourse: 'Meydan',
          raceDate: daysFromToday(9),
        })
        .expect(403);
      expect(race.body).toEqual(NOT_AGREED);
    } finally {
      rules.current = 1;
    }
  });

  it('always lets a member remove their own comment and update, agreed or not', async () => {
    for (const [, token, id] of roles()) {
      await forget(id);
      const own = await savedComment(id, 'Take me down');
      await request(server())
        .delete(`${comments()}/${own.id}`)
        .set(as(token))
        .expect(204);
    }
    const other = await postUpdate();
    await request(server())
      .delete(`/updates/${other}`)
      .set(as(s.token.one))
      .expect(204);
  });

  it('keeps reading, likes, seen, views and reports open before agreeing', async () => {
    for (const [, , id] of roles()) await forget(id);
    const owner = as(s.token.owner);
    const trainer = as(s.token.one);
    const byTrainer = await savedComment(s.accounts.one.id, 'From the yard');

    await request(server()).get('/updates').set(owner).expect(200);
    await request(server()).get(`/updates/${updateId}`).set(owner).expect(200);
    await request(server()).get(comments()).set(owner).expect(200);
    await request(server())
      .put(`/updates/${updateId}/like`)
      .set(owner)
      .expect(204);
    await request(server())
      .delete(`/updates/${updateId}/like`)
      .set(owner)
      .expect(204);
    await request(server()).post('/updates/seen').set(owner).expect(204);
    await request(server())
      .post(`/updates/${updateId}/views`)
      .set(owner)
      .expect(204);
    await request(server())
      .post(`/updates/${updateId}/views`)
      .set(trainer)
      .expect(204);
    await request(server())
      .post('/reports')
      .set(owner)
      .send({ kind: 'comment', id: byTrainer.id, reason: 'spam' })
      .expect(201);
    await request(server())
      .post('/reports')
      .set(trainer)
      .send({ kind: 'member', id: s.accounts.owner.id, reason: 'abuse' })
      .expect(201);
    await request(server()).get('/me').set(as(s.token.admin)).expect(200);
  });

  describe('races and horses a trainer adds or edits', () => {
    const trainer = () => as(s.token.one);
    const race = (raceName = 'Rules Stakes') => ({
      horseId: s.horseOne.id,
      raceName,
      racecourse: 'Meydan',
      raceDate: daysFromToday(7),
    });
    // Written straight into the database, so a trainer who has not agreed still has a race to edit or remove.
    const savedRace = async (raceName: string) => {
      const [row] = await db
        .insert(raceEntries)
        .values({
          ...race(raceName),
          trainerId: s.accounts.one.id,
          addedBy: s.accounts.one.id,
        })
        .returning();
      return row!;
    };
    const liveRaces = () =>
      db
        .select({ id: raceEntries.id, raceName: raceEntries.raceName })
        .from(raceEntries)
        .where(
          and(
            eq(raceEntries.trainerId, s.accounts.one.id),
            isNull(raceEntries.deletedAt),
          ),
        );
    const stable = () =>
      db
        .select({ id: horses.id, name: horses.name })
        .from(horses)
        .where(eq(horses.addedBy, s.accounts.one.id));

    it('refuses a trainer who has not agreed, on adding or editing a race or a horse, and saves nothing', async () => {
      await forget(s.accounts.one.id);
      const own = await savedRace('Saved Stakes');
      const racesBefore = await liveRaces();
      const horsesBefore = await stable();

      for (const res of [
        await request(server())
          .post('/race-entries')
          .set(trainer())
          .send(race()),
        await request(server())
          .patch(`/race-entries/${own.id}`)
          .set(trainer())
          .send(race('Changed Stakes')),
        await request(server())
          .post('/horses')
          .set(trainer())
          .send({ name: 'Rules Runner' }),
        await request(server())
          .patch(`/horses/${s.horseOne.id}`)
          .set(trainer())
          .send({ name: 'Renamed Runner' }),
      ]) {
        expect(res.status).toBe(403);
        expect(res.body).toEqual(NOT_AGREED);
      }

      expect(await liveRaces()).toEqual(racesBefore);
      expect(await stable()).toEqual(horsesBefore);
    });

    it('always lets a trainer remove their own race, agreed or not', async () => {
      await forget(s.accounts.one.id);
      const own = await savedRace('Removed Stakes');
      await request(server())
        .delete(`/race-entries/${own.id}`)
        .set(trainer())
        .expect(204);
      expect((await liveRaces()).map((r) => r.id)).not.toContain(own.id);
    });

    it('lets the trainer add and edit races and horses once they agree', async () => {
      await forget(s.accounts.one.id);
      await agree(s.token.one);
      const { body: added } = await request(server())
        .post('/race-entries')
        .set(trainer())
        .send(race())
        .expect(201);
      expect(added).toMatchObject({ raceName: 'Rules Stakes' });
      await request(server())
        .patch(`/race-entries/${added.id}`)
        .set(trainer())
        .send(race('Changed Stakes'))
        .expect(200);

      const { body: horse } = await request(server())
        .post('/horses')
        .set(trainer())
        .send({ name: 'Rules Runner' })
        .expect(201);
      const { body: renamed } = await request(server())
        .patch(`/horses/${horse.id}`)
        .set(trainer())
        .send({ name: 'Renamed Runner' })
        .expect(200);
      expect(renamed).toMatchObject({ id: horse.id, name: 'Renamed Runner' });
    });
  });

  it('still needs a sign-in first (401 before 403)', async () => {
    await request(server())
      .post(comments())
      .send({ body: 'Nobody' })
      .expect(401);
    await request(server())
      .post(comments())
      .set(as(s.token.removed))
      .send({ body: 'Removed' })
      .expect(401);
  });
});
