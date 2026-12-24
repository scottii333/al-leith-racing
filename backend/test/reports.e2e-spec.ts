import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { and, eq, inArray, ne, or } from 'drizzle-orm';
import type { Database } from '../src/database/database.js';
import {
  horseTrainers,
  notifications,
  profiles,
  reports,
  updateComments,
  updates,
} from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

describe('Reports (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  let updateOne: string;
  let removedUpdate: string;
  let ownerComment: string;
  let ownerTwoComment: string;
  let adminComment: string;
  let trainerComment: string;
  let hiddenComment: string;
  let commentOnRemoved: string;
  let removedAccount: string;
  let secondAdmin: string;
  let ownerTwo: string;
  let invitedOwner: string;
  const server = () => app.getHttpServer();
  const report = (token: string, body: object) =>
    request(server()).post('/reports').set(as(token)).send(body);

  async function postUpdate(
    trainerId: string,
    horseId: string,
    removed = false,
  ) {
    const [row] = await db
      .insert(updates)
      .values({
        trainerId,
        horseId,
        postedBy: trainerId,
        deletedAt: removed ? new Date() : null,
      })
      .returning();
    return row!.id;
  }

  async function comment(updateId: string, profileId: string, hidden = false) {
    const [row] = await db
      .insert(updateComments)
      .values({
        updateId,
        profileId,
        body: 'A comment',
        deletedAt: hidden ? new Date() : null,
      })
      .returning();
    return row!.id;
  }

  // Who got a notification about this report, read straight from the database.
  async function notifiedAbout(reportId: string) {
    const rows = await db
      .select({ profileId: notifications.profileId, kind: notifications.kind })
      .from(notifications)
      .where(eq(notifications.reportId, reportId));
    return rows;
  }

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'reports');
    const extra = await db
      .insert(profiles)
      .values([
        {
          cognitoId: 'reports-admin-two',
          email: 'reports-admin-two@example.com',
          fullName: 'Reports Admin Two',
          role: 'system_admin',
          status: 'active',
        },
        {
          cognitoId: 'reports-owner-two',
          email: 'reports-owner-two@example.com',
          fullName: 'Reports Owner Two',
          role: 'owner',
          status: 'active',
        },
        {
          cognitoId: 'reports-owner-invited',
          email: 'reports-owner-invited@example.com',
          fullName: 'Reports Owner Invited',
          role: 'owner',
          status: 'invited',
        },
        {
          cognitoId: 'reports-admin-removed',
          email: 'reports-admin-removed@example.com',
          fullName: 'Reports Admin Removed',
          role: 'system_admin',
          status: 'removed',
        },
      ])
      .returning();
    secondAdmin = extra[0]!.id;
    ownerTwo = extra[1]!.id;
    invitedOwner = extra[2]!.id;
    const [removed] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.cognitoId, s.token.removed));
    removedAccount = removed!.id;

    updateOne = await postUpdate(s.accounts.one.id, s.horseOne.id);
    removedUpdate = await postUpdate(s.accounts.one.id, s.horseOne.id, true);
    ownerComment = await comment(updateOne, s.accounts.owner.id);
    ownerTwoComment = await comment(updateOne, ownerTwo);
    adminComment = await comment(updateOne, s.accounts.admin.id);
    trainerComment = await comment(updateOne, s.accounts.one.id);
    hiddenComment = await comment(updateOne, ownerTwo, true);
    commentOnRemoved = await comment(removedUpdate, ownerTwo);
  });
  afterAll(() => app.close());

  it('needs a sign-in, and refuses the system admin, who acts on reports instead', async () => {
    await request(server())
      .post('/reports')
      .send({ kind: 'update', id: updateOne, reason: 'spam' })
      .expect(401);
    await report(s.token.admin, {
      kind: 'update',
      id: updateOne,
      reason: 'spam',
    }).expect(403);
  });

  it("lets an owner report a trainer's update, and tells every system admin and nobody else", async () => {
    const res = await report(s.token.owner, {
      kind: 'update',
      id: updateOne,
      reason: 'false',
      details: '  Wrong horse in the video  ',
    }).expect(201);
    expect(res.body).toEqual({ id: expect.any(String) });

    const [saved] = await db
      .select()
      .from(reports)
      .where(eq(reports.id, res.body.id));
    expect(saved).toMatchObject({
      reporterId: s.accounts.owner.id,
      kind: 'update',
      updateId: updateOne,
      commentId: null,
      profileId: null,
      reason: 'false',
      details: 'Wrong horse in the video',
      state: 'open',
      action: null,
      closedBy: null,
      closedAt: null,
    });

    // Every system admin in the database who has not been removed, from every test file.
    const admins = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(
        and(eq(profiles.role, 'system_admin'), ne(profiles.status, 'removed')),
      );
    const told = await notifiedAbout(res.body.id);
    expect(told.map((row) => row.profileId).sort()).toEqual(
      admins.map((row) => row.id).sort(),
    );
    expect(told.map((row) => row.profileId)).toEqual(
      expect.arrayContaining([s.accounts.admin.id, secondAdmin]),
    );
    expect(told.every((row) => row.kind === 'newReport')).toBe(true);

    const list = await request(server())
      .get('/notifications')
      .set(as(s.token.admin))
      .expect(200);
    expect(list.body.items[0]).toMatchObject({
      kind: 'newReport',
      actor: { id: s.accounts.owner.id },
      report: { id: res.body.id, kind: 'update' },
      update: null,
    });
    // The reported trainer, the reporter and other members hear nothing.
    for (const token of [s.token.one, s.token.two, s.token.owner])
      expect(
        (
          await request(server())
            .get('/notifications')
            .set(as(token))
            .expect(200)
        ).body.items.some(
          (item: { kind: string }) => item.kind === 'newReport',
        ),
      ).toBe(false);
  });

  it('answers "Already reported" while the same person\'s report is open, even for two at once', async () => {
    const again = await report(s.token.owner, {
      kind: 'update',
      id: updateOne,
      reason: 'spam',
    }).expect(409);
    expect(again.body.message).toBe('Already reported');

    const body = { kind: 'member', id: s.accounts.two.id, reason: 'spam' };
    const both = await Promise.all([
      report(s.token.owner, body),
      report(s.token.owner, body),
    ]);
    expect(both.map((res) => res.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);

    // Someone else may still report the same thing.
    await report('reports-owner-two', {
      kind: 'update',
      id: updateOne,
      reason: 'spam',
    }).expect(201);
  });

  it("lets an owner report someone else's comment and someone else's account", async () => {
    await report(s.token.owner, {
      kind: 'comment',
      id: ownerTwoComment,
      reason: 'abuse',
    }).expect(201);
    await report(s.token.owner, {
      kind: 'comment',
      id: trainerComment,
      reason: 'abuse',
    }).expect(201);
    const res = await report(s.token.owner, {
      kind: 'member',
      id: s.accounts.one.id,
      reason: 'other',
      details: 'Keeps posting the same video',
    }).expect(201);
    const [saved] = await db
      .select()
      .from(reports)
      .where(eq(reports.id, res.body.id));
    expect(saved).toMatchObject({
      kind: 'member',
      profileId: s.accounts.one.id,
      reason: 'other',
    });
  });

  it("lets a trainer report someone else's comment on their own update, and someone else's account", async () => {
    await report(s.token.one, {
      kind: 'comment',
      id: ownerComment,
      reason: 'abuse',
    }).expect(201);
    await report(s.token.one, {
      kind: 'member',
      id: s.accounts.owner.id,
      reason: 'abuse',
    }).expect(201);
  });

  it('answers "not found" for the system admin\'s comment or account, and tells nobody (decision 0075)', async () => {
    // The new-report notifications these two members have caused so far, from every earlier test.
    const sentBy = async () =>
      (
        await db
          .select({ id: notifications.id })
          .from(notifications)
          .where(
            and(
              eq(notifications.kind, 'newReport'),
              inArray(notifications.actorId, [
                s.accounts.owner.id,
                s.accounts.one.id,
              ]),
            ),
          )
      ).length;
    const before = await sentBy();

    for (const [token, kind, id] of [
      [s.token.owner, 'member', s.accounts.admin.id],
      [s.token.owner, 'member', secondAdmin],
      [s.token.owner, 'comment', adminComment],
      [s.token.one, 'member', s.accounts.admin.id],
      // The admin's comment on the trainer's own update, which the trainer can see.
      [s.token.one, 'comment', adminComment],
    ] as const) {
      const res = await report(token, { kind, id, reason: 'abuse' }).expect(
        404,
      );
      expect(res.body.message).toBe(
        kind === 'member' ? 'Account not found' : 'Comment not found',
      );
    }

    const saved = await db
      .select({ id: reports.id })
      .from(reports)
      .where(
        or(
          eq(reports.commentId, adminComment),
          inArray(reports.profileId, [s.accounts.admin.id, secondAdmin]),
        ),
      );
    expect(saved).toEqual([]);
    expect(await sentBy()).toBe(before);
  });

  it("hides another trainer's update, its comments and their account from a trainer (R3)", async () => {
    await report(s.token.two, {
      kind: 'update',
      id: updateOne,
      reason: 'spam',
    }).expect(404);
    await report(s.token.two, {
      kind: 'comment',
      id: ownerComment,
      reason: 'spam',
    }).expect(404);
    await report(s.token.two, {
      kind: 'member',
      id: s.accounts.one.id,
      reason: 'spam',
    }).expect(404);
  });

  it('refuses reporting your own update, comment or account', async () => {
    await report(s.token.one, {
      kind: 'update',
      id: updateOne,
      reason: 'spam',
    }).expect(403);
    await report(s.token.one, {
      kind: 'comment',
      id: trainerComment,
      reason: 'spam',
    }).expect(403);
    await report(s.token.owner, {
      kind: 'comment',
      id: ownerComment,
      reason: 'spam',
    }).expect(403);
    await report(s.token.owner, {
      kind: 'member',
      id: s.accounts.owner.id,
      reason: 'spam',
    }).expect(403);
    await report(s.token.one, {
      kind: 'member',
      id: s.accounts.one.id,
      reason: 'spam',
    }).expect(403);
  });

  it('refuses an owner who used to be a trainer reporting their own old update', async () => {
    const [former] = await db
      .insert(profiles)
      .values({
        cognitoId: 'reports-former-trainer',
        email: 'reports-former-trainer@example.com',
        fullName: 'Reports Former Trainer',
        role: 'trainer',
        status: 'active',
      })
      .returning();
    await db
      .insert(horseTrainers)
      .values({ horseId: s.horseOne.id, trainerId: former!.id });
    const oldUpdate = await postUpdate(former!.id, s.horseOne.id);
    await db
      .update(profiles)
      .set({ role: 'owner' })
      .where(eq(profiles.id, former!.id));

    await report('reports-former-trainer', {
      kind: 'update',
      id: oldUpdate,
      reason: 'spam',
    }).expect(403);
  });

  it('lets a member report an account that was invited but has not signed in yet', async () => {
    const res = await report(s.token.one, {
      kind: 'member',
      id: invitedOwner,
      reason: 'spam',
    }).expect(201);
    const [saved] = await db
      .select()
      .from(reports)
      .where(eq(reports.id, res.body.id));
    expect(saved).toMatchObject({ kind: 'member', profileId: invitedOwner });
  });

  it('answers "not found" for a removed update, comment or account, or one that does not exist', async () => {
    for (const [kind, id] of [
      ['update', removedUpdate],
      ['comment', hiddenComment],
      ['comment', commentOnRemoved],
      ['member', removedAccount],
      ['update', '0193b6a2-7c1e-7d3a-9f00-1a2b3c4d5e6f'],
      // A comment's id is not an update's id.
      ['update', adminComment],
    ] as const)
      await report(s.token.owner, { kind, id, reason: 'spam' }).expect(404);
  });

  it('keeps a quoted rude word in the explanation, so people can say what they report (decision 0116)', async () => {
    const details = 'They wrote "fuck" to the trainer';
    const res = await report('reports-owner-two', {
      kind: 'comment',
      id: trainerComment,
      reason: 'abuse',
      details,
    }).expect(201);
    const [saved] = await db
      .select({ details: reports.details })
      .from(reports)
      .where(eq(reports.id, res.body.id));
    expect(saved).toEqual({ details });
  });

  it('needs a known reason, an explanation for "Something else", and at most 500 letters', async () => {
    const ok = { kind: 'member', id: s.accounts.two.id };
    await report(s.token.one, { ...ok, reason: 'other' }).expect(400);
    await report(s.token.one, {
      ...ok,
      reason: 'other',
      details: '   ',
    }).expect(400);
    await report(s.token.one, {
      ...ok,
      reason: 'spam',
      details: 'x'.repeat(501),
    }).expect(400);
    await report(s.token.one, { ...ok, reason: 'boring' }).expect(400);
    await report(s.token.one, { ...ok, kind: 'horse', reason: 'spam' }).expect(
      400,
    );
    await report(s.token.one, {
      kind: 'update',
      id: 'not-a-uuid',
      reason: 'spam',
    }).expect(400);
  });
});
