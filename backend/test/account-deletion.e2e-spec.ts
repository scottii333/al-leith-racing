import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { and, count, eq, inArray, sql } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  auditLog,
  dailyUploads,
  devices,
  horses,
  horseTrainers,
  horseWins,
  notifications,
  profiles,
  raceEntries,
  reports,
  updateComments,
  updateLikes,
  updateMedia,
  updates,
  updateViews,
  wins,
} from '../src/database/schema/index.js';
import { as, asLongAgo, asUndated, createTestApp } from './support/test-app.js';
import type { FakeMediaStorage } from './support/fake-media-storage.js';
import type { FakeMemberAccounts } from './support/fake-member-accounts.js';
import type { FakePushSender } from './support/fake-push-sender.js';
import { seedStable } from './support/seed.js';

// Every table with a column that points at an account. A new one must be handled by account deletion (R21) before it is added here.
const POINTS_AT_ACCOUNTS = [
  'audit_log.actor_id',
  'daily_uploads.profile_id',
  'devices.profile_id',
  'horse_wins.added_by',
  'horses.added_by',
  // One link together with added_by: a horse carries its trainer's review mark (decision 0125).
  'horses.is_review',
  'horse_trainers.trainer_id',
  'notifications.actor_id',
  'notifications.profile_id',
  'race_entries.added_by',
  'reports.closed_by',
  'reports.profile_id',
  'reports.reporter_id',
  'update_comments.profile_id',
  'update_likes.profile_id',
  'update_views.profile_id',
  'updates.posted_by',
];

describe('A member deletes their own account (e2e, R21)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let accounts: FakeMemberAccounts;
  let storage: FakeMediaStorage;
  let push: FakePushSender;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const remove = (headers: Record<string, string>) =>
    request(server()).delete('/me').set(headers);

  beforeAll(async () => {
    ({ app, db, accounts, storage, push } = await createTestApp());
    s = await seedStable(db, 'acctdelete');
  });
  afterAll(() => app.close());

  // What the trainer made, plus what other people made on it, and the reverse.
  async function seedActivity() {
    const one = s.accounts.one.id;
    const [mine, theirs] = await db
      .insert(updates)
      .values([
        {
          trainerId: one,
          horseId: s.horseOne.id,
          postedBy: one,
          description: 'Mine',
        },
        {
          trainerId: s.accounts.two.id,
          horseId: s.horseTwo.id,
          postedBy: s.accounts.two.id,
          description: 'Theirs',
        },
      ])
      .returning();
    await db.insert(updateMedia).values({
      updateId: mine!.id,
      position: 1,
      mediaKey: `updates/${mine!.id}/video.mp4`,
      posterKey: `updates/${mine!.id}/poster.jpg`,
      status: 'ready',
    });
    const [onMine, onTheirs] = await db
      .insert(updateComments)
      .values([
        { updateId: mine!.id, profileId: s.accounts.owner.id, body: 'Nice' },
        { updateId: theirs!.id, profileId: one, body: 'Well done' },
      ])
      .returning();
    await db.insert(updateLikes).values([
      { updateId: mine!.id, profileId: s.accounts.owner.id },
      { updateId: theirs!.id, profileId: one },
    ]);
    await db.insert(updateViews).values([
      { updateId: mine!.id, profileId: s.accounts.owner.id },
      { updateId: theirs!.id, profileId: one },
    ]);
    await db.insert(notifications).values([
      {
        profileId: s.accounts.owner.id,
        kind: 'newPost',
        actorId: one,
        updateId: theirs!.id,
      },
      {
        profileId: one,
        kind: 'newPost',
        actorId: s.accounts.two.id,
        updateId: theirs!.id,
      },
    ]);
    await db
      .insert(dailyUploads)
      .values({ profileId: one, day: '2026-01-01', files: 1, bytes: 1 });
    await db.insert(devices).values({
      profileId: one,
      platform: 'ios',
      pushToken: `token-${randomUUID()}`,
      snsEndpoint: 'endpoint:deleted-trainer',
    });
    await db.insert(raceEntries).values({
      horseId: s.horseOne.id,
      trainerId: one,
      raceName: 'Test Cup',
      racecourse: 'Meydan',
      raceDate: '2099-01-01',
      addedBy: one,
    });
    await db.insert(horseWins).values({
      horseId: s.horseOne.id,
      addedBy: one,
      raceName: 'Old Cup',
      racecourse: 'Meydan',
      country: 'AE',
      raceDate: '2024-01-01',
    });
    const filed = await db
      .insert(reports)
      .values([
        {
          reporterId: s.accounts.owner.id,
          kind: 'update',
          updateId: mine!.id,
          reason: 'spam',
        },
        {
          reporterId: s.accounts.owner.id,
          kind: 'comment',
          commentId: onTheirs!.id,
          reason: 'spam',
        },
        {
          reporterId: s.accounts.owner.id,
          kind: 'member',
          profileId: one,
          reason: 'abuse',
        },
        {
          reporterId: one,
          kind: 'update',
          updateId: theirs!.id,
          reason: 'false',
        },
      ])
      .returning();
    return {
      mine: mine!,
      theirs: theirs!,
      onMine: onMine!,
      onTheirs: onTheirs!,
      filed,
    };
  }

  it('asks for the password again when it was typed long ago or never dated, and changes nothing', async () => {
    const before = await db.select().from(profiles);
    for (const headers of [asLongAgo(s.token.one), asUndated(s.token.one)]) {
      const res = await remove(headers).expect(403);
      expect(res.body).toMatchObject({
        errorCode: 'recent_sign_in_required',
        message: 'Sign in again to delete an account',
      });
    }
    expect(await db.select().from(profiles)).toEqual(before);
    expect(accounts.deleted).toEqual([]);
  });

  it('turns away a request with no sign-in, a removed account and a role-less account', async () => {
    await request(server()).delete('/me').expect(401);
    await remove(as(s.token.removed)).expect(401);
    await remove(as(s.token.user)).expect(401);
  });

  it('limits repeated tries, so the password cannot be guessed through this address', async () => {
    const [guesser] = await db
      .insert(profiles)
      .values({
        cognitoId: `acctdelete-guesser`,
        email: 'acctdelete-guesser@example.com',
        fullName: 'Guesser',
        role: 'owner',
        status: 'active',
      })
      .returning();
    for (let i = 0; i < 3; i += 1)
      await remove(asLongAgo('acctdelete-guesser')).expect(403);
    await remove(asLongAgo('acctdelete-guesser')).expect(429);
    expect(guesser).toBeDefined();
  });

  it('erases the trainer, what they made and what hung on it, and keeps what is not theirs', async () => {
    const a = await seedActivity();
    const one = s.accounts.one.id;
    const [{ n: publicWins } = { n: 0 }] = await db
      .select({ n: count() })
      .from(wins);
    const [stored] = await db
      .update(profiles)
      .set({ photoKey: `profiles/${one}/me.jpg` })
      .where(eq(profiles.id, one))
      .returning();
    await db
      .update(horses)
      .set({ photoKey: `horses/${s.horseOne.id}/star.jpg` })
      .where(eq(horses.id, s.horseOne.id));
    for (const key of [
      stored!.photoKey!,
      `horses/${s.horseOne.id}/star.jpg`,
      `updates/${a.mine.id}/video.mp4`,
      `updates/${a.mine.id}/poster.jpg`,
    ])
      storage.files.set(key, { bytes: 5, contentType: 'image/jpeg' });

    await remove(as(s.token.one)).expect(204);
    // Amazon's copy of the phone's push address goes too, as our Privacy Policy says.
    expect(push.forgotten).toEqual(['endpoint:deleted-trainer']);

    const [row] = await db.select().from(profiles).where(eq(profiles.id, one));
    expect(row).toMatchObject({
      fullName: 'Deleted account',
      email: `deleted-${one}@deleted.invalid`,
      cognitoId: `deleted-${one}`,
      status: 'removed',
      photoKey: null,
      rulesVersion: null,
    });
    expect(row!.deletedAt).not.toBeNull();

    const gone = async (table: typeof updates | typeof updateMedia) =>
      (await db.select().from(table)).filter((r) =>
        JSON.stringify(r).includes(a.mine.id),
      );
    expect(await gone(updates)).toEqual([]);
    expect(await gone(updateMedia)).toEqual([]);
    expect(
      await db.select().from(updates).where(eq(updates.id, a.theirs.id)),
    ).toHaveLength(1);
    expect(
      await db
        .select()
        .from(updateComments)
        .where(inArray(updateComments.id, [a.onMine.id, a.onTheirs.id])),
    ).toEqual([]);
    for (const [table, column] of [
      [updateLikes, updateLikes.profileId],
      [updateViews, updateViews.profileId],
      [dailyUploads, dailyUploads.profileId],
      [devices, devices.profileId],
    ] as const)
      expect(await db.select().from(table).where(eq(column, one))).toEqual([]);
    expect(
      await db
        .select()
        .from(notifications)
        .where(
          sql`${notifications.profileId} = ${one} or ${notifications.actorId} = ${one}`,
        ),
    ).toEqual([]);
    expect(
      await db.select().from(raceEntries).where(eq(raceEntries.trainerId, one)),
    ).toEqual([]);
    expect(
      await db.select().from(horses).where(eq(horses.addedBy, one)),
    ).toEqual([]);
    expect(
      await db
        .select()
        .from(horseTrainers)
        .where(eq(horseTrainers.trainerId, one)),
    ).toEqual([]);
    expect(
      await db.select().from(horseWins).where(eq(horseWins.addedBy, one)),
    ).toEqual([]);
    expect(
      await db
        .select()
        .from(horseWins)
        .where(eq(horseWins.horseId, s.horseOne.id)),
    ).toEqual([]);
    // The other trainer's horse and the public wins stay.
    expect(
      await db.select().from(horses).where(eq(horses.id, s.horseTwo.id)),
    ).toHaveLength(1);
    const [{ n: winsAfter } = { n: -1 }] = await db
      .select({ n: count() })
      .from(wins);
    expect(winsAfter).toBe(publicWins);

    // Reports about what was deleted go with it; the report about the account and the one it filed stay.
    const left = await db
      .select({ id: reports.id })
      .from(reports)
      .where(
        inArray(
          reports.id,
          a.filed.map((r) => r.id),
        ),
      );
    expect(left.map((r) => r.id).sort()).toEqual(
      [a.filed[2]!.id, a.filed[3]!.id].sort(),
    );
    expect(storage.deleted.sort()).toEqual(
      [
        stored!.photoKey!,
        `horses/${s.horseOne.id}/star.jpg`,
        `updates/${a.mine.id}/video.mp4`,
        `updates/${a.mine.id}/poster.jpg`,
      ].sort(),
    );
    expect(accounts.deleted).toEqual([s.token.one]);
    expect(accounts.disabled).toEqual([]);
  });

  it('records the deletion with no personal data, and the admin record still lists it', async () => {
    const one = s.accounts.one.id;
    const entries = await db
      .select()
      .from(auditLog)
      .where(
        and(eq(auditLog.targetId, one), eq(auditLog.action, 'delete_account')),
      );
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      actorId: one,
      targetTable: 'profiles',
      details: {},
    });
    const res = await request(server())
      .get('/audit-log')
      .set(as(s.token.admin))
      .expect(200);
    const line = (
      res.body.items as { action: string; actor: { fullName: string } }[]
    ).find((item) => item.action === 'delete_account');
    expect(line).toMatchObject({
      actor: { fullName: 'Deleted account' },
      target: null,
    });
    expect(JSON.stringify(res.body)).not.toContain('deleted@');
  });

  it('turns the same pass away afterwards, and a second try is not a second deletion', async () => {
    await request(server()).get('/me').set(as(s.token.one)).expect(401);
    await remove(as(s.token.one)).expect(401);
    expect(
      await db
        .select()
        .from(auditLog)
        .where(
          and(
            eq(auditLog.targetId, s.accounts.one.id),
            eq(auditLog.action, 'delete_account'),
          ),
        ),
    ).toHaveLength(1);
  });

  it('hides the emptied record from the admin tools, and frees the email for a new invite', async () => {
    const list = await request(server())
      .get('/members?limit=100')
      .set(as(s.token.admin))
      .expect(200);
    expect(
      (list.body.items as { id: string }[]).map((m) => m.id),
    ).not.toContain(s.accounts.one.id);
    await request(server())
      .get(`/members/${s.accounts.one.id}`)
      .set(as(s.token.admin))
      .expect(404);
    await request(server())
      .post('/members')
      .set(as(s.token.admin))
      .send({
        fullName: 'Accounts Trainer Again',
        email: s.accounts.one.email,
        role: 'trainer',
      })
      .expect(201);
  });

  it('deletes an owner too, who has no horses or races', async () => {
    await remove(as(s.token.owner)).expect(204);
    await request(server()).get('/me').set(as(s.token.owner)).expect(401);
    const [row] = await db
      .select({ name: profiles.fullName })
      .from(profiles)
      .where(eq(profiles.id, s.accounts.owner.id));
    expect(row!.name).toBe('Deleted account');
  });

  it('still deletes when Cognito or storage fail, and then disables the sign-in instead', async () => {
    const [two] = await db
      .insert(profiles)
      .values({
        cognitoId: 'acctdelete-fails',
        email: 'acctdelete-fails@example.com',
        fullName: 'Fails',
        role: 'owner',
        status: 'active',
      })
      .returning();
    accounts.failDeleting = true;
    storage.failDeleting = true;
    try {
      await remove(as('acctdelete-fails')).expect(204);
    } finally {
      accounts.failDeleting = false;
      storage.failDeleting = false;
    }
    expect(accounts.disabled).toContain('acctdelete-fails');
    expect(accounts.signedOut).toContain('acctdelete-fails');
    const [row] = await db
      .select({ at: profiles.deletedAt })
      .from(profiles)
      .where(eq(profiles.id, two!.id));
    expect(row!.at).not.toBeNull();
  });

  it('keeps the only system admin, with a code the app knows, and lets one of two go', async () => {
    const others = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(
        and(eq(profiles.role, 'system_admin'), eq(profiles.status, 'active')),
      );
    const spare = others
      .map((o) => o.id)
      .filter((id) => id !== s.accounts.admin.id);
    // Other test files leave their own admins behind in the shared test database.
    await db
      .update(profiles)
      .set({ status: 'removed' })
      .where(inArray(profiles.id, spare.length ? spare : [randomUUID()]));
    try {
      const refused = await remove(as(s.token.admin)).expect(409);
      expect(refused.body).toMatchObject({ errorCode: 'last_system_admin' });
      const [still] = await db
        .select({ at: profiles.deletedAt, name: profiles.fullName })
        .from(profiles)
        .where(eq(profiles.id, s.accounts.admin.id));
      expect(still!.at).toBeNull();
      expect(still!.name).not.toBe('Deleted account');
      expect(accounts.deleted).not.toContain(s.token.admin);

      await db.insert(profiles).values({
        cognitoId: 'acctdelete-second-admin',
        email: 'acctdelete-second-admin@example.com',
        fullName: 'Second Admin',
        role: 'system_admin',
        status: 'active',
      });
      await remove(as(s.token.admin)).expect(204);
      await request(server()).get('/me').set(as(s.token.admin)).expect(401);
    } finally {
      if (spare.length)
        await db
          .update(profiles)
          .set({ status: 'active' })
          .where(inArray(profiles.id, spare));
    }
  });

  it('lists every column that points at an account, so a new one cannot be forgotten', async () => {
    const result = await db.execute<{ link: string }>(sql`
      select distinct c.conrelid::regclass::text || '.' || a.attname as link
      from pg_constraint c
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any (c.conkey)
      where c.contype = 'f' and c.confrelid = 'app.profiles'::regclass
    `);
    const found = result.rows.map((r) => r.link.replace(/^app\./, '')).sort();
    expect(found).toEqual([...POINTS_AT_ACCOUNTS].sort());
  });
});
