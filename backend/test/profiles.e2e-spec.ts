import type { INestApplication } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { auditLog, devices } from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

describe('Accounts and admin tools (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const records = (targetId: string, action: string) =>
    db
      .select()
      .from(auditLog)
      .where(and(eq(auditLog.targetId, targetId), eq(auditLog.action, action)));

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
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
      createdAt: s.accounts.one.createdAt.toISOString(),
      rulesToAccept: false,
    });
    await request(server()).get('/me').expect(401);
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
    expect(record!.details).toEqual({
      from: 'Accounts owner',
      to: 'Accounts Owner Corrected',
    });
  });

  it('lets the admin change a role, never to an admin (R2)', async () => {
    const url = `/members/${s.accounts.owner.id}/role`;
    await request(server())
      .patch(url)
      .set(as(s.token.admin))
      .send({ role: 'system_admin' })
      .expect(400);

    const res = await request(server())
      .patch(url)
      .set(as(s.token.admin))
      .send({ role: 'trainer' })
      .expect(200);
    expect(res.body.role).toBe('trainer');
    // The new role counts at once: the account now sees only its own horses, and has none yet (R3).
    const horses = await request(server())
      .get('/horses')
      .set(as(s.token.owner))
      .expect(200);
    expect(horses.body.items).toEqual([]);

    await request(server())
      .patch(url)
      .set(as(s.token.admin))
      .send({ role: 'owner' })
      .expect(200);
    const changes = await records(s.accounts.owner.id, 'change_role');
    expect(changes.map((r) => r.details)).toEqual(
      expect.arrayContaining([
        { from: 'owner', to: 'trainer' },
        { from: 'trainer', to: 'owner' },
      ]),
    );
    expect(changes).toHaveLength(2);
  });

  it('never lets the admin change their own account or lock themselves out', async () => {
    const own = `/members/${s.accounts.admin.id}`;
    await request(server())
      .patch(`${own}/role`)
      .set(as(s.token.admin))
      .send({ role: 'owner' })
      .expect(403);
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
      .send({ platform: 'android', pushToken: 'accounts-phone' })
      .expect(204);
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
    expect(await records(s.accounts.two.id, 'remove')).toHaveLength(1);
    await request(server()).delete(url).set(as(s.token.admin)).expect(404);
    const after = await request(server())
      .get(url)
      .set(as(s.token.admin))
      .expect(200);
    expect(after.body.status).toBe('removed');
  });
});
