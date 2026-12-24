import { randomUUID } from 'node:crypto';
import { Logger, type INestApplication } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { auditLog, profiles } from '../src/database/schema/index.js';
import type { FakeMemberAccounts } from './support/fake-member-accounts.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

const MINUTE = 60_000;

describe('Sending an invite again (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let cognito: FakeMemberAccounts;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const again = (id: string, token = s.token.admin) =>
    request(server()).post(`/members/${id}/invite`).set(as(token));
  const invites = (id: string) =>
    db
      .select()
      .from(auditLog)
      .where(and(eq(auditLog.targetId, id), eq(auditLog.action, 'invite')))
      .orderBy(auditLog.id);
  const emailsTo = (email: string) =>
    cognito.invited.filter((sent) => sent === email).length;

  // Someone invited a while ago; `sentAgo` is when their last invite went out.
  async function invitedPerson(key: string, sentAgo = 8 * 24 * 60 * MINUTE) {
    const [person] = await db
      .insert(profiles)
      .values({
        cognitoId: `invite-again-${key}`,
        email: `invite-again-${key}@example.com`,
        fullName: 'Again Invited',
        role: 'owner',
        status: 'invited',
      })
      .returning();
    await db.insert(auditLog).values({
      actorId: s.accounts.admin.id,
      action: 'invite',
      targetTable: 'profiles',
      targetId: person!.id,
      details: { role: 'owner' },
      createdAt: new Date(Date.now() - sentAgo),
    });
    return person!;
  }

  beforeAll(async () => {
    ({ app, db, accounts: cognito } = await createTestApp());
    s = await seedStable(db, 'again');
  });
  afterAll(() => app.close());
  beforeEach(() => {
    cognito.failSending = false;
  });

  it('emails the invite again, answers nothing back, and notes it in the admin record', async () => {
    const person = await invitedPerson('expired');
    const res = await again(person.id).expect(204);
    expect(res.text).toBe('');
    expect(emailsTo(person.email)).toBe(1);
    const records = await invites(person.id);
    expect(records).toHaveLength(2);
    expect(records[1]).toMatchObject({
      actorId: s.accounts.admin.id,
      targetTable: 'profiles',
      details: { role: 'owner', kind: 'again' },
    });
    const shown = await request(server())
      .get('/audit-log?limit=1&show=invites')
      .set(as(s.token.admin))
      .expect(200);
    expect(shown.body.items[0]).toMatchObject({
      action: 'invite',
      details: { role: 'owner', kind: 'again' },
      target: { id: person.id },
    });
  });

  it('sends at most one a minute to the same member, the first invite included', async () => {
    const invited = await request(server())
      .post('/members')
      .set(as(s.token.admin))
      .send({
        role: 'owner',
        fullName: 'Just Invited',
        email: 'again-just@example.com',
      })
      .expect(201);
    await again(invited.body.id).expect(429);
    expect(emailsTo('again-just@example.com')).toBe(1);

    const recent = await invitedPerson('recent', 50_000);
    await again(recent.id).expect(429);
    const waited = await invitedPerson('waited', 70_000);
    await again(waited.id).expect(204);
    const refused = await again(waited.id).expect(429);
    expect(refused.body.message).toBe(
      'An invite was just sent. Try again in a minute.',
    );
    expect(await invites(waited.id)).toHaveLength(2);
    // Another member is not held up by it.
    const other = await invitedPerson('other');
    await again(other.id).expect(204);
  });

  it('sends one email when two taps arrive together', async () => {
    const person = await invitedPerson('twice');
    // A slow email keeps the first request open while the second one arrives.
    const send = cognito.sendInvite.bind(cognito);
    const slow = vi
      .spyOn(cognito, 'sendInvite')
      .mockImplementation(async (email) => {
        await new Promise((resolve) => setTimeout(resolve, 200));
        return send(email);
      });
    const answers = await Promise.all([again(person.id), again(person.id)]);
    slow.mockRestore();
    expect(answers.map((res) => res.status).sort()).toEqual([204, 429]);
    expect(emailsTo(person.email)).toBe(1);
    expect(await invites(person.id)).toHaveLength(2);
  });

  it('notes nothing when the email cannot be sent, so it can be tried again at once', async () => {
    const person = await invitedPerson('failed');
    cognito.failSending = true;
    await again(person.id).expect(503);
    expect(await invites(person.id)).toHaveLength(1);
    cognito.failSending = false;
    await again(person.id).expect(204);
  });

  it('refuses a member who has already signed in', async () => {
    const res = await again(s.accounts.owner.id).expect(409);
    expect(res.body.message).toBe('This member has already signed in');
    expect(emailsTo(s.accounts.owner.email)).toBe(0);
    expect(await invites(s.accounts.owner.id)).toEqual([]);
  });

  it('refuses it once an invited member has signed in', async () => {
    const person = await invitedPerson('first-sign-in');
    await request(server()).get('/me').set(as(person.cognitoId)).expect(200);
    await again(person.id).expect(409);
    expect(emailsTo(person.email)).toBe(0);
  });

  it('answers like the other admin actions for a removed, unknown or made-up account, or an admin', async () => {
    const person = await invitedPerson('removed');
    await request(server())
      .delete(`/members/${person.id}`)
      .set(as(s.token.admin))
      .expect(204);
    await again(person.id).expect(404);
    await again(randomUUID()).expect(404);
    await again('not-an-id').expect(400);
    await again(s.accounts.admin.id).expect(403);
    expect(emailsTo(person.email)).toBe(0);
  });

  it('lets only the system admin send it (R14)', async () => {
    const person = await invitedPerson('others');
    await again(person.id, s.token.owner).expect(403);
    await again(person.id, s.token.one).expect(403);
    await request(server()).post(`/members/${person.id}/invite`).expect(401);
    expect(emailsTo(person.email)).toBe(0);
    expect(await invites(person.id)).toHaveLength(1);
  });

  it('writes no email in the log or the record', async () => {
    const lines: unknown[] = [];
    const levels = ['log', 'warn', 'error', 'debug'] as const;
    const spies = levels.map((level) =>
      vi
        .spyOn(Logger.prototype, level)
        .mockImplementation((...line) => void lines.push(line)),
    );
    const person = await invitedPerson('quiet');
    await again(person.id).expect(204);
    spies.forEach((spy) => spy.mockRestore());
    expect(JSON.stringify(lines)).not.toContain(person.email);
    const details = (await invites(person.id)).map((record) => record.details);
    expect(JSON.stringify(details)).not.toContain(person.email);
  });
});
