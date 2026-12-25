import { Logger, type INestApplication } from '@nestjs/common';
import { and, eq, or } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { auditLog, devices, profiles } from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import type { FakeMemberAccounts } from './support/fake-member-accounts.js';
import type { FakePushSender } from './support/fake-push-sender.js';
import { seedStable } from './support/seed.js';

describe('Accounts and admin tools (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let accounts: FakeMemberAccounts;
  let push: FakePushSender;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const records = (targetId: string, action: string) =>
    db
      .select()
      .from(auditLog)
      .where(and(eq(auditLog.targetId, targetId), eq(auditLog.action, action)));

  beforeAll(async () => {
    ({ app, db, accounts, push } = await createTestApp());
    s = await seedStable(db, 'accounts');
  });
  afterAll(() => app.close());

  it('shows each member their own account, apart from the public Team page', async () => {
    const res = await request(server())
      .get('/me')
      .set(as(s.token.one))
      .expect(200);
    expect(res.body).toEqual({
      id: s.accounts.one.id,
      fullName: 'Accounts Trainer One',
      email: s.accounts.one.email,
      role: 'trainer',
      status: 'active',
      photoUrl: null,
      createdAt: s.accounts.one.createdAt.toISOString(),
      rulesToAccept: false,
    });
    await request(server()).get('/me').expect(401);
  });

  it('marks an invited member active the first time they ask for their account, and writes no admin record', async () => {
    const [invited] = await db
      .insert(profiles)
      .values({
        cognitoId: 'accounts-invited',
        email: 'accounts-invited@example.com',
        fullName: 'Accounts Invited',
        role: 'owner',
        status: 'invited',
      })
      .returning();
    const statusForTheAdmin = async () => {
      const res = await request(server())
        .get(`/members/${invited!.id}`)
        .set(as(s.token.admin))
        .expect(200);
      return res.body.status as string;
    };
    expect(await statusForTheAdmin()).toBe('invited');
    for (let i = 0; i < 2; i++) {
      const res = await request(server())
        .get('/me')
        .set(as('accounts-invited'))
        .expect(200);
      expect(res.body.status).toBe('active');
    }
    expect(await statusForTheAdmin()).toBe('active');
    expect(
      await db
        .select()
        .from(auditLog)
        .where(eq(auditLog.targetId, invited!.id)),
    ).toEqual([]);
  });

  it('never makes a removed account active again', async () => {
    await request(server()).get('/me').set(as(s.token.removed)).expect(401);
    const [removed] = await db
      .select({ status: profiles.status })
      .from(profiles)
      .where(eq(profiles.cognitoId, s.token.removed));
    expect(removed!.status).toBe('removed');
  });

  it('pages the account list by the last account seen, A to Z', async () => {
    const first = await request(server())
      .get('/members?limit=2')
      .set(as(s.token.admin))
      .expect(200);
    expect(first.body.items).toHaveLength(2);
    expect(first.body.next).toBe(first.body.items[1].id);
    const second = await request(server())
      .get(`/members?limit=2&after=${first.body.next}`)
      .set(as(s.token.admin))
      .expect(200);
    const seen = [...first.body.items, ...second.body.items].map(
      (m: { id: string }) => m.id,
    );
    expect(new Set(seen).size).toBe(seen.length);
    await request(server())
      .get('/members?limit=101')
      .set(as(s.token.admin))
      .expect(400);
  });

  it('lists every account for the system admin only (R14)', async () => {
    const res = await request(server())
      .get('/members')
      .set(as(s.token.admin))
      .expect(200);
    const ids = res.body.items.map((m: { id: string }) => m.id);
    expect(ids).toEqual(
      expect.arrayContaining([s.accounts.one.id, s.accounts.owner.id]),
    );
    await request(server()).get('/members').set(as(s.token.owner)).expect(403);
    await request(server())
      .get(`/members/${s.accounts.owner.id}`)
      .set(as(s.token.one))
      .expect(403);
  });

  it('lets the admin correct a name, never to initials, and records it (R13)', async () => {
    const url = `/members/${s.accounts.owner.id}/name`;
    await request(server())
      .patch(url)
      .set(as(s.token.admin))
      .send({ fullName: 'K. Burke' })
      .expect(400);
    await request(server())
      .patch(url)
      .set(as(s.token.owner))
      .send({ fullName: 'Owner Changed' })
      .expect(403);
    const res = await request(server())
      .patch(url)
      .set(as(s.token.admin))
      .send({ fullName: '  Accounts   Owner Corrected ' })
      .expect(200);
    expect(res.body.fullName).toBe('Accounts Owner Corrected');
    const [record] = await records(s.accounts.owner.id, 'rename');
    expect(record!.details).toEqual({});
  });

  it('has no way to change a role: it is fixed at the invite (R2)', async () => {
    const url = `/members/${s.accounts.owner.id}/role`;
    for (const role of ['trainer', 'system_admin'])
      await request(server())
        .patch(url)
        .set(as(s.token.admin))
        .send({ role })
        .expect(404);
    const res = await request(server())
      .get(`/members/${s.accounts.owner.id}`)
      .set(as(s.token.admin))
      .expect(200);
    expect(res.body.role).toBe('owner');
    expect(await records(s.accounts.owner.id, 'change_role')).toHaveLength(0);
  });

  it('never lets the admin change their own account or lock themselves out', async () => {
    const own = `/members/${s.accounts.admin.id}`;
    await request(server())
      .patch(`${own}/name`)
      .set(as(s.token.admin))
      .send({ fullName: 'Someone Else' })
      .expect(403);
    await request(server()).delete(own).set(as(s.token.admin)).expect(403);
  });

  it('removes access at once, forgets their phones, and records it', async () => {
    await request(server())
      .post('/devices')
      .set(as(s.token.two))
      .send({ platform: 'android', pushToken: 'accounts-phone-token-0001' })
      .expect(204);
    await db
      .update(devices)
      .set({ snsEndpoint: 'endpoint:removed-member' })
      .where(eq(devices.profileId, s.accounts.two.id));
    const url = `/members/${s.accounts.two.id}`;
    await request(server()).delete(url).set(as(s.token.owner)).expect(403);
    await request(server()).delete(url).set(as(s.token.admin)).expect(204);
    await request(server()).get('/me').set(as(s.token.two)).expect(401);
    expect(
      await db
        .select()
        .from(devices)
        .where(eq(devices.profileId, s.accounts.two.id)),
    ).toEqual([]);
    const removed = await records(s.accounts.two.id, 'remove');
    expect(removed).toHaveLength(1);
    expect(removed[0]!.details).toEqual({});
    // Cognito is told too, so the phone cannot renew its pass (T-01).
    expect(push.forgotten).toEqual(['endpoint:removed-member']);
    expect(accounts.disabled).toEqual([s.token.two]);
    expect(accounts.signedOut).toEqual([s.token.two]);
    await request(server()).delete(url).set(as(s.token.admin)).expect(404);
    const after = await request(server())
      .get(url)
      .set(as(s.token.admin))
      .expect(200);
    expect(after.body.status).toBe('removed');
  });

  it('keeps no name or email in the admin record, so a deleted account leaves none (decision 0066)', async () => {
    const rows = await db
      .select()
      .from(auditLog)
      .where(
        or(
          eq(auditLog.targetId, s.accounts.owner.id),
          eq(auditLog.targetId, s.accounts.two.id),
        ),
      );
    expect(rows.length).toBeGreaterThan(0);
    const saved = JSON.stringify(rows.map((r) => r.details));
    for (const text of [
      s.accounts.owner.fullName,
      s.accounts.owner.email,
      'Accounts Owner Corrected',
      s.accounts.two.fullName,
      s.accounts.two.email,
    ])
      expect(saved).not.toContain(text);
  });

  it('still removes access when Cognito cannot be reached, and says which account to end by hand', async () => {
    const log = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    accounts.failEnding = true;
    try {
      await request(server())
        .delete(`/members/${s.accounts.owner.id}`)
        .set(as(s.token.admin))
        .expect(204);
    } finally {
      accounts.failEnding = false;
    }
    await request(server()).get('/me').set(as(s.token.owner)).expect(401);
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining(`removed account ${s.token.owner}`),
    );
    expect(accounts.disabled).not.toContain(s.token.owner);
    log.mockRestore();
  });
});
