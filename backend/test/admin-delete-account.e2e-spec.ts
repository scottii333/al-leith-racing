import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { auditLog, horses, profiles } from '../src/database/schema/index.js';
import type { FakeMemberAccounts } from './support/fake-member-accounts.js';
import { seedStable } from './support/seed.js';
import { as, asLongAgo, asUndated, createTestApp } from './support/test-app.js';

// What is erased is tested in account-deletion.e2e-spec.ts: both addresses use the same step.
describe('The system admin deletes a member for good (e2e, decision 0117)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let accounts: FakeMemberAccounts;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const remove = (id: string, headers: Record<string, string> = {}) =>
    request(server()).delete(`/members/${id}/account`).set(headers);

  // Three tries a minute are allowed to one admin, so each test brings its own.
  async function newAccount(
    role: 'system_admin' | 'owner' = 'system_admin',
    status: 'active' | 'removed' = 'active',
  ) {
    const token = `admindelete-${randomUUID()}`;
    const [row] = await db
      .insert(profiles)
      .values({
        cognitoId: token,
        email: `${token}@example.com`,
        fullName: `Admindelete ${role}`,
        role,
        status,
      })
      .returning();
    return { token, id: row!.id, email: row!.email };
  }
  const stored = async (id: string) =>
    (await db.select().from(profiles).where(eq(profiles.id, id)))[0]!;

  beforeAll(async () => {
    ({ app, db, accounts } = await createTestApp());
    s = await seedStable(db, 'admindelete');
  });
  afterAll(async () => {
    // Other test files count the admins in the shared test database.
    await db
      .update(profiles)
      .set({ status: 'removed' })
      .where(eq(profiles.fullName, 'Admindelete system_admin'));
    await app.close();
  });

  it('is for the system admin only', async () => {
    const { id } = s.accounts.two;
    await remove(id).expect(401);
    await remove(id, as(s.token.owner)).expect(403);
    await remove(id, as(s.token.one)).expect(403);
    await remove(id, as(s.token.two)).expect(403);
    expect((await stored(id)).deletedAt).toBeNull();
  });

  it('asks for the admin’s password again when it was typed long ago or never dated', async () => {
    const admin = await newAccount();
    const { id } = s.accounts.two;
    for (const headers of [asLongAgo(admin.token), asUndated(admin.token)]) {
      const res = await remove(id, headers).expect(403);
      expect(res.body).toMatchObject({ errorCode: 'recent_sign_in_required' });
    }
    expect((await stored(id)).deletedAt).toBeNull();
    expect(accounts.deleted).toEqual([]);
  });

  it('refuses the admin’s own account and another admin’s', async () => {
    const admin = await newAccount();
    const other = await newAccount();
    await remove(admin.id, as(admin.token)).expect(403);
    await remove(other.id, as(admin.token)).expect(403);
    for (const { id } of [admin, other])
      expect((await stored(id)).deletedAt).toBeNull();
    expect(accounts.deleted).toEqual([]);
  });

  it('answers 404 for an account that does not exist and 400 for an odd id', async () => {
    const admin = await newAccount();
    await remove(randomUUID(), as(admin.token)).expect(404);
    await remove('not-an-id', as(admin.token)).expect(400);
  });

  it('erases a trainer at once, writes who did it, and leaves the other trainer alone', async () => {
    const admin = await newAccount();
    const { id, email } = s.accounts.one;
    await remove(id, as(admin.token)).expect(204);

    expect(await stored(id)).toMatchObject({
      fullName: 'Deleted account',
      email: `deleted-${id}@deleted.invalid`,
      status: 'removed',
      deletedAt: expect.any(Date),
    });
    expect(accounts.deleted).toEqual([s.token.one]);
    await request(server()).get('/me').set(as(s.token.one)).expect(401);
    const horsesOf = (trainer: string) =>
      db.select().from(horses).where(eq(horses.addedBy, trainer));
    expect(await horsesOf(id)).toEqual([]);
    expect(await horsesOf(s.accounts.two.id)).toHaveLength(1);
    expect((await stored(s.accounts.two.id)).deletedAt).toBeNull();

    const lines = await db
      .select()
      .from(auditLog)
      .where(eq(auditLog.targetId, id));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      actorId: admin.id,
      action: 'delete_account',
      targetTable: 'profiles',
      details: {},
    });
    const record = await request(server())
      .get('/audit-log')
      .set(as(admin.token))
      .expect(200);
    expect(
      (record.body.items as { id: number }[]).find(
        (line) => line.id === lines[0]!.id,
      ),
    ).toMatchObject({
      actor: { fullName: 'Admindelete system_admin' },
      target: null,
    });

    // A second try finds nobody and writes nothing, and the email can be invited again.
    await remove(id, as(admin.token)).expect(404);
    expect(
      await db.select().from(auditLog).where(eq(auditLog.targetId, id)),
    ).toHaveLength(1);
    await request(server())
      .post('/members')
      .set(as(admin.token))
      .send({ fullName: 'Admindelete Again', email, role: 'trainer' })
      .expect(201);
  });

  it('also deletes someone whose access was removed before', async () => {
    const admin = await newAccount();
    const blocked = await newAccount('owner', 'removed');
    await remove(blocked.id, as(admin.token)).expect(204);
    expect((await stored(blocked.id)).deletedAt).not.toBeNull();
    expect(accounts.deleted).toContain(blocked.token);
  });

  it('allows three tries a minute, so a stolen session cannot empty the stable', async () => {
    const admin = await newAccount();
    for (let i = 0; i < 3; i += 1)
      await remove(randomUUID(), as(admin.token)).expect(404);
    await remove(s.accounts.two.id, as(admin.token)).expect(429);
    expect((await stored(s.accounts.two.id)).deletedAt).toBeNull();
  });
});
