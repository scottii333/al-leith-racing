import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { Client } from 'pg';
import type { Database } from '../src/database/database.js';
import {
  auditLog,
  horseTrainers,
  notifications,
  profiles,
  reports,
  updateComments,
  updates,
} from '../src/database/schema/index.js';
import type { FakeMemberAccounts } from './support/fake-member-accounts.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

type Item = {
  id: string;
  state: string;
  kind: string;
  target: Record<string, unknown>;
  closed: Record<string, unknown> | null;
};

describe('Admin › Reports (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let accounts: FakeMemberAccounts;
  let s: Awaited<ReturnType<typeof seedStable>>;
  let ownerTwo: string;
  let ownerThree: string;
  let updateOne: string;
  let rudeComment: string;
  const ownerTwoToken = 'moderation-owner-two';
  const ownerThreeToken = 'moderation-owner-three';
  const server = () => app.getHttpServer();

  const report = async (token: string, body: object) =>
    (
      await request(server())
        .post('/reports')
        .set(as(token))
        .send(body)
        .expect(201)
    ).body.id as string;
  const close = (id: string, action: string, token = s.token.admin) =>
    request(server())
      .post(`/reports/${id}/close`)
      .set(as(token))
      .send({ action });

  // Every page of the admin's list, read with small pages so the cursor is used.
  async function wholeList(limit = 2): Promise<Item[]> {
    const items: Item[] = [];
    let after: string | null = null;
    do {
      const body: { items: Item[]; next: string | null } = (
        await request(server())
          .get('/reports')
          .query(after ? { limit, after } : { limit })
          .set(as(s.token.admin))
          .expect(200)
      ).body;
      items.push(...body.items);
      after = body.next;
    } while (after);
    return items;
  }
  // A new account of its own, so removing its access does not change the other tests' people.
  async function newAccount(key: string, role: 'owner' | 'trainer') {
    const [row] = await db
      .insert(profiles)
      .values({
        cognitoId: `moderation-${key}`,
        email: `moderation-${key}@example.com`,
        fullName: `Moderation ${key}`,
        role,
        status: 'active',
      })
      .returning();
    return row!.id;
  }
  const statusOf = async (id: string) =>
    (
      await db
        .select({ status: profiles.status })
        .from(profiles)
        .where(eq(profiles.id, id))
    )[0]!.status;
  const removeRecords = (id: string) =>
    db
      .select()
      .from(auditLog)
      .where(and(eq(auditLog.action, 'remove'), eq(auditLog.targetId, id)));
  const notificationCount = async () =>
    (
      await db.select({ count: sql<number>`count(*)::int` }).from(notifications)
    )[0]!.count;
  const closeRecords = (ids: string[]) =>
    db
      .select()
      .from(auditLog)
      .where(
        and(
          eq(auditLog.action, 'close_report'),
          inArray(auditLog.targetId, ids),
        ),
      );

  beforeAll(async () => {
    ({ app, db, accounts } = await createTestApp());
    s = await seedStable(db, 'moderation');
    const extra = await db
      .insert(profiles)
      .values([
        {
          cognitoId: ownerTwoToken,
          email: 'moderation-owner-two@example.com',
          fullName: 'Moderation Owner Two',
          role: 'owner',
          status: 'active',
        },
        {
          cognitoId: ownerThreeToken,
          email: 'moderation-owner-three@example.com',
          fullName: 'Moderation Owner Three',
          role: 'owner',
          status: 'active',
        },
      ])
      .returning();
    ownerTwo = extra[0]!.id;
    ownerThree = extra[1]!.id;
    const [update] = await db
      .insert(updates)
      .values({
        trainerId: s.accounts.one.id,
        horseId: s.horseOne.id,
        postedBy: s.accounts.one.id,
      })
      .returning();
    updateOne = update!.id;
    const [comment] = await db
      .insert(updateComments)
      .values({ updateId: updateOne, profileId: ownerTwo, body: 'Rude words' })
      .returning();
    rudeComment = comment!.id;
  });
  afterAll(() => app.close());

  it('lets only the system admin list, count and close reports', async () => {
    const id = await report(s.token.owner, {
      kind: 'member',
      id: ownerThree,
      reason: 'spam',
    });
    for (const path of ['/reports', '/reports/open-count'])
      await request(server()).get(path).expect(401);
    for (const token of [s.token.owner, s.token.one, ownerTwoToken]) {
      await request(server()).get('/reports').set(as(token)).expect(403);
      await request(server())
        .get('/reports/open-count')
        .set(as(token))
        .expect(403);
      await close(id, 'no_action', token).expect(403);
    }
    const [still] = await db.select().from(reports).where(eq(reports.id, id));
    expect(still!.state).toBe('open');
    await close(id, 'no_action').expect(200);
  });

  it('lists open reports newest first, then closed ones, with who reported and what it is about', async () => {
    const onUpdate = await report(s.token.owner, {
      kind: 'update',
      id: updateOne,
      reason: 'false',
      details: 'Wrong horse',
    });
    const onComment = await report(s.token.owner, {
      kind: 'comment',
      id: rudeComment,
      reason: 'abuse',
    });
    const onAccount = await report(s.token.one, {
      kind: 'member',
      id: ownerThree,
      reason: 'spam',
    });

    const items = await wholeList();
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
    const firstClosed = items.findIndex((item) => item.state === 'closed');
    expect(firstClosed).toBeGreaterThan(-1);
    expect(items.slice(firstClosed).every((i) => i.state === 'closed')).toBe(
      true,
    );
    const mine = items
      .filter((item) => [onUpdate, onComment, onAccount].includes(item.id))
      .map((item) => item.id);
    expect(mine).toEqual([onAccount, onComment, onUpdate]);

    const byId = new Map(items.map((item) => [item.id, item]));
    expect(byId.get(onUpdate)).toEqual({
      id: onUpdate,
      kind: 'update',
      reason: 'false',
      details: 'Wrong horse',
      createdAt: expect.any(String),
      state: 'open',
      reporter: { id: s.accounts.owner.id, fullName: 'Moderation owner' },
      target: {
        id: updateOne,
        trainer: {
          id: s.accounts.one.id,
          fullName: 'Moderation Trainer One',
        },
        horse: { id: s.horseOne.id, name: 'Moderation Star' },
        hidden: false,
      },
      closed: null,
    });
    expect(byId.get(onComment)!.target).toEqual({
      id: rudeComment,
      updateId: updateOne,
      author: { id: ownerTwo, fullName: 'Moderation Owner Two' },
      body: 'Rude words',
      hidden: false,
    });
    expect(byId.get(onAccount)!.target).toEqual({
      id: ownerThree,
      fullName: 'Moderation Owner Three',
      role: 'owner',
      status: 'active',
    });
  });

  it('counts the open reports', async () => {
    const before = (
      await request(server())
        .get('/reports/open-count')
        .set(as(s.token.admin))
        .expect(200)
    ).body;
    await report(ownerTwoToken, {
      kind: 'member',
      id: s.accounts.owner.id,
      reason: 'spam',
    });
    const after = await request(server())
      .get('/reports/open-count')
      .set(as(s.token.admin))
      .expect(200);
    expect(after.body).toEqual({ count: before.count + 1 });
  });

  it('refuses a bad action, Remove content on an account, and a report that does not exist', async () => {
    const id = await report(ownerTwoToken, {
      kind: 'member',
      id: ownerThree,
      reason: 'abuse',
    });
    await close(id, 'delete_everything').expect(400);
    await request(server())
      .post(`/reports/${id}/close`)
      .set(as(s.token.admin))
      .send({})
      .expect(400);
    await request(server())
      .post('/reports/not-a-uuid/close')
      .set(as(s.token.admin))
      .send({ action: 'no_action' })
      .expect(400);
    const res = await close(id, 'remove_content').expect(400);
    expect(res.body.message).toBe('Only an update or a comment can be removed');
    await close('0193b6a2-7c1e-7d3a-9f00-1a2b3c4d5e6f', 'no_action').expect(
      404,
    );
  });

  it('Remove content hides the update, closes every open report about it, writes the admin record and tells nobody', async () => {
    const [mine] = await db
      .select({ id: reports.id })
      .from(reports)
      .where(and(eq(reports.updateId, updateOne), eq(reports.state, 'open')));
    const second = await report(ownerTwoToken, {
      kind: 'update',
      id: updateOne,
      reason: 'spam',
    });
    const notified = await notificationCount();

    const res = await close(mine!.id, 'remove_content').expect(200);
    expect(res.body).toEqual({ closed: [mine!.id, second].sort() });

    const [update] = await db
      .select()
      .from(updates)
      .where(eq(updates.id, updateOne));
    expect(update!.deletedAt).not.toBeNull();
    const closed = await db
      .select()
      .from(reports)
      .where(inArray(reports.id, [mine!.id, second]));
    for (const row of closed)
      expect(row).toMatchObject({
        state: 'closed',
        action: 'remove_content',
        closedBy: s.accounts.admin.id,
        closedAt: expect.any(Date),
      });

    const hidden = await db
      .select()
      .from(auditLog)
      .where(
        and(eq(auditLog.action, 'hide'), eq(auditLog.targetId, updateOne)),
      );
    expect(hidden).toHaveLength(1);
    const records = await closeRecords([mine!.id, second]);
    expect(records).toHaveLength(2);
    for (const record of records)
      expect(record).toMatchObject({
        actorId: s.accounts.admin.id,
        targetTable: 'reports',
        details: { kind: 'update', action: 'remove_content' },
      });
    expect(await notificationCount()).toBe(notified);

    const item = (await wholeList(50)).find((i) => i.id === mine!.id)!;
    expect(item.target.hidden).toBe(true);
    expect(item.closed).toEqual({
      action: 'remove_content',
      by: { id: s.accounts.admin.id, fullName: 'Moderation admin' },
      at: expect.any(String),
    });
  });

  it('answers 409 for a report that is already closed, by itself or with the matching ones', async () => {
    const closedIds = (
      await db
        .select({ id: reports.id })
        .from(reports)
        .where(eq(reports.updateId, updateOne))
    ).map((row) => row.id);
    for (const id of closedIds) {
      const res = await close(id, 'no_action').expect(409);
      expect(res.body.message).toBe('Report already closed');
    }
    expect(await closeRecords(closedIds)).toHaveLength(closedIds.length);
  });

  it('Remove access removes the comment writer and closes the reports about that comment', async () => {
    const [mine] = await db
      .select({ id: reports.id })
      .from(reports)
      .where(
        and(eq(reports.commentId, rudeComment), eq(reports.state, 'open')),
      );
    const notified = await notificationCount();

    const res = await close(mine!.id, 'remove_access').expect(200);
    expect(res.body).toEqual({ closed: [mine!.id] });

    const [account] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, ownerTwo));
    expect(account!.status).toBe('removed');
    const removed = await db
      .select()
      .from(auditLog)
      .where(
        and(eq(auditLog.action, 'remove'), eq(auditLog.targetId, ownerTwo)),
      );
    expect(removed).toHaveLength(1);
    expect(await closeRecords([mine!.id])).toHaveLength(1);
    expect(await notificationCount()).toBe(notified);
    // The removed member is signed out of the members' area at once, and Cognito is told too (T-01).
    await request(server()).get('/me').set(as(ownerTwoToken)).expect(401);
    expect(accounts.disabled).toEqual([ownerTwoToken]);
    expect(accounts.signedOut).toEqual([ownerTwoToken]);
  });

  it('No action leaves the account as it was and still writes the admin record', async () => {
    const open = await db
      .select({ id: reports.id })
      .from(reports)
      .where(and(eq(reports.profileId, ownerThree), eq(reports.state, 'open')));
    expect(open.length).toBeGreaterThan(1);

    const res = await close(open[0]!.id, 'no_action').expect(200);
    expect(res.body.closed).toEqual(open.map((row) => row.id).sort());
    const [account] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, ownerThree));
    expect(account!.status).toBe('active');
    const records = await closeRecords(open.map((row) => row.id));
    expect(records).toHaveLength(open.length);
    expect(records[0]!.details).toEqual({
      kind: 'member',
      action: 'no_action',
    });
  });

  it('shows a comment the admin already hid as hidden, and Remove content then only closes the report', async () => {
    const [comment] = await db
      .insert(updateComments)
      .values({
        updateId: updateOne,
        profileId: ownerThree,
        body: 'Another one',
      })
      .returning();
    await db
      .update(updates)
      .set({ deletedAt: null })
      .where(eq(updates.id, updateOne));
    const id = await report(s.token.owner, {
      kind: 'comment',
      id: comment!.id,
      reason: 'spam',
    });
    await request(server())
      .delete(`/updates/${updateOne}/comments/${comment!.id}`)
      .set(as(s.token.admin))
      .expect(204);

    const item = (await wholeList(50)).find((i) => i.id === id)!;
    expect(item.target.hidden).toBe(true);

    await close(id, 'remove_content').expect(200);
    const hides = await db
      .select()
      .from(auditLog)
      .where(
        and(eq(auditLog.action, 'hide'), eq(auditLog.targetId, comment!.id)),
      );
    expect(hides).toHaveLength(1);
  });

  it('lets only one of two closes at the same time through', async () => {
    const id = await report(s.token.owner, {
      kind: 'member',
      id: s.accounts.one.id,
      reason: 'spam',
    });
    const both = await Promise.all([
      close(id, 'no_action'),
      close(id, 'no_action'),
    ]);
    expect(both.map((res) => res.status).sort((a, b) => a - b)).toEqual([
      200, 409,
    ]);
    expect(await closeRecords([id])).toHaveLength(1);
  });

  it('never lists a report whose update was deleted for good', async () => {
    const [update] = await db
      .insert(updates)
      .values({
        trainerId: s.accounts.one.id,
        horseId: s.horseOne.id,
        postedBy: s.accounts.one.id,
      })
      .returning();
    const id = await report(s.token.owner, {
      kind: 'update',
      id: update!.id,
      reason: 'spam',
    });
    expect((await wholeList(50)).some((i) => i.id === id)).toBe(true);
    await db.delete(updates).where(eq(updates.id, update!.id));
    expect((await wholeList(50)).some((i) => i.id === id)).toBe(false);
  });

  it("Remove access on a report about an update removes that update's trainer", async () => {
    const trainer = await newAccount('trainer-three', 'trainer');
    await db
      .insert(horseTrainers)
      .values({ horseId: s.horseOne.id, trainerId: trainer });
    const [update] = await db
      .insert(updates)
      .values({ trainerId: trainer, horseId: s.horseOne.id, postedBy: trainer })
      .returning();
    const id = await report(s.token.owner, {
      kind: 'update',
      id: update!.id,
      reason: 'abuse',
    });

    await close(id, 'remove_access').expect(200);
    expect(await statusOf(trainer)).toBe('removed');
    expect(await removeRecords(trainer)).toHaveLength(1);
    // Only the access goes: the update itself is not hidden.
    const [after] = await db
      .select()
      .from(updates)
      .where(eq(updates.id, update!.id));
    expect(after!.deletedAt).toBeNull();
    await request(server())
      .get('/me')
      .set(as('moderation-trainer-three'))
      .expect(401);
  });

  it('Remove access on a report about an account removes that account', async () => {
    const owner = await newAccount('owner-four', 'owner');
    const id = await report(s.token.owner, {
      kind: 'member',
      id: owner,
      reason: 'abuse',
    });

    await close(id, 'remove_access').expect(200);
    expect(await statusOf(owner)).toBe('removed');
    expect(await removeRecords(owner)).toHaveLength(1);
    expect(await closeRecords([id])).toHaveLength(1);
  });

  it('pages one report at a time through the open and closed parts, with none missing or twice', async () => {
    const together = await newAccount('paging-together', 'owner');
    const alone = await newAccount('paging-alone', 'owner');
    const open = await newAccount('paging-open', 'owner');
    // Three reports about the same account close in one step, so they share their closing time.
    const batch = [
      await report(s.token.owner, {
        kind: 'member',
        id: together,
        reason: 'spam',
      }),
      await report(s.token.one, {
        kind: 'member',
        id: together,
        reason: 'spam',
      }),
      await report(ownerThreeToken, {
        kind: 'member',
        id: together,
        reason: 'spam',
      }),
    ];
    const single = await report(s.token.owner, {
      kind: 'member',
      id: alone,
      reason: 'abuse',
    });
    const stillOpen = await report(s.token.owner, {
      kind: 'member',
      id: open,
      reason: 'false',
    });
    await close(single, 'no_action').expect(200);
    await close(batch[1]!, 'no_action').expect(200);
    const sameTime = await db
      .select({ closedAt: reports.closedAt })
      .from(reports)
      .where(inArray(reports.id, batch));
    expect(new Set(sameTime.map((row) => row.closedAt!.getTime())).size).toBe(
      1,
    );

    const items = await wholeList(1);
    const ids = items.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    const all = await db
      .select({ id: reports.id })
      .from(reports)
      .orderBy(
        sql`${reports.state} = 'open' desc`,
        sql`${reports.closedAt} desc`,
        sql`${reports.id} desc`,
      );
    expect(ids).toEqual(all.map((row) => row.id));

    const firstClosed = items.findIndex((item) => item.state === 'closed');
    const openPart = items.slice(0, firstClosed);
    const closedPart = items.slice(firstClosed);
    expect(openPart.every((item) => item.state === 'open')).toBe(true);
    expect(closedPart.every((item) => item.state === 'closed')).toBe(true);
    expect(openPart.map((item) => item.id)).toEqual(
      openPart
        .map((item) => item.id)
        .sort()
        .reverse(),
    );
    // The batch closed after the single report, so it comes first, newest report first within it.
    const mine = closedPart
      .map((item) => item.id)
      .filter((id) => [...batch, single].includes(id));
    expect(mine).toEqual([...[...batch].sort().reverse(), single]);
    expect(openPart.some((item) => item.id === stillOpen)).toBe(true);
  });

  it('makes a close wait for a report another step holds, then lets only one of two closes through', async () => {
    const id = await report(s.token.owner, {
      kind: 'member',
      id: s.accounts.two.id,
      reason: 'spam',
    });
    const holder = new Client({ connectionString: process.env.DATABASE_URL });
    await holder.connect();
    try {
      await holder.query('begin');
      await holder.query(
        'select id from app.reports where id = $1 for update',
        [id],
      );
      const both = Promise.all([
        close(id, 'no_action').then((res) => res.status),
        close(id, 'no_action').then((res) => res.status),
      ]);
      // Both closes must be waiting on the held row before it is let go.
      const waiting = async () =>
        (
          await holder.query<{ n: number }>(
            `select count(*)::int as n from pg_stat_activity
             where datname = current_database() and wait_event_type = 'Lock'`,
          )
        ).rows[0]!.n;
      for (let i = 0; i < 100 && (await waiting()) < 2; i++)
        await new Promise((resolve) => setTimeout(resolve, 20));
      expect(await waiting()).toBe(2);
      await holder.query('rollback');
      expect((await both).sort((a, b) => a - b)).toEqual([200, 409]);
    } finally {
      await holder.end();
    }
    expect(await closeRecords([id])).toHaveLength(1);
  });
});
