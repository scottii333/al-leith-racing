import type { INestApplication } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { auditLog, profiles, trainers } from '../src/database/schema/index.js';
import type { FakeMemberAccounts } from './support/fake-member-accounts.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

describe('Inviting members (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let cognito: FakeMemberAccounts;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const invite = (body: object, token = s.token.admin) =>
    request(server()).post('/members').set(as(token)).send(body);
  const profileOf = async (email: string) =>
    (await db.select().from(profiles).where(eq(profiles.email, email)))[0];

  beforeAll(async () => {
    ({ app, db, accounts: cognito } = await createTestApp());
    s = await seedStable(db, 'invites');
  });
  afterAll(() => app.close());
  beforeEach(() => {
    cognito.failSending = false;
    cognito.failDeleting = false;
  });

  it('lets the admin invite an owner: Cognito account, invited profile, email, record (R14)', async () => {
    const res = await invite({
      role: 'owner',
      fullName: '  Invited   Owner ',
      email: ' Invited.Owner@Example.com ',
    }).expect(201);
    expect(res.body).toMatchObject({
      email: 'invited.owner@example.com',
      fullName: 'Invited Owner',
      role: 'owner',
      status: 'invited',
      trainer: null,
    });
    const saved = await profileOf('invited.owner@example.com');
    expect(cognito.accounts.get(saved!.cognitoId)).toBe(
      'invited.owner@example.com',
    );
    expect(cognito.invited).toContain('invited.owner@example.com');
    const [record] = await db
      .select()
      .from(auditLog)
      .where(
        and(eq(auditLog.targetId, saved!.id), eq(auditLog.action, 'invite')),
      );
    expect(record).toMatchObject({
      actorId: s.accounts.admin.id,
      details: {
        email: 'invited.owner@example.com',
        role: 'owner',
        trainerId: null,
      },
    });
  });

  it('links an invited trainer to their place on the team (R2)', async () => {
    const [newTrainer] = await db
      .insert(trainers)
      .values({
        slug: 'invites-trainer-new',
        fullName: 'Invites Trainer New',
        country: 'uae',
        teamOrder: 3,
      })
      .returning();
    const res = await invite({
      role: 'trainer',
      trainerId: newTrainer!.id,
      fullName: 'Invites Trainer New',
      email: 'new.trainer@example.com',
    }).expect(201);
    expect(res.body).toMatchObject({
      role: 'trainer',
      status: 'invited',
      trainer: { id: newTrainer!.id, slug: 'invites-trainer-new' },
    });
    expect(cognito.invited).toContain('new.trainer@example.com');
  });

  it('refuses a second account for a trainer who already has one', async () => {
    const res = await invite({
      role: 'trainer',
      trainerId: s.trainerTwo.id,
      fullName: 'Second Trainer Account',
      email: 'second.trainer@example.com',
    });
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('This trainer already has an account');
    expect(cognito.has('second.trainer@example.com')).toBe(false);
    expect(cognito.invited).not.toContain('second.trainer@example.com');
    expect(await profileOf('second.trainer@example.com')).toBeUndefined();
  });

  it('refuses an unknown trainer and removes the Cognito account it made', async () => {
    await invite({
      role: 'trainer',
      trainerId: '00000000-0000-4000-8000-000000000000',
      fullName: 'Nobody Known',
      email: 'unknown.trainer@example.com',
    }).expect(400);
    expect(cognito.has('unknown.trainer@example.com')).toBe(false);
    expect(cognito.invited).not.toContain('unknown.trainer@example.com');
  });

  it('refuses an email our database already has, and emails nobody', async () => {
    const res = await invite({
      role: 'owner',
      fullName: 'Copy Of Owner',
      email: s.accounts.owner.email.toUpperCase(),
    }).expect(409);
    expect(res.body.message).toBe('This email already has an account');
    expect(cognito.has(s.accounts.owner.email)).toBe(false);
    expect(cognito.invited).not.toContain(s.accounts.owner.email);
  });

  it('refuses an email Cognito already has, without saving anything', async () => {
    await cognito.create('only.in.cognito@example.com');
    await invite({
      role: 'owner',
      fullName: 'Only In Cognito',
      email: 'only.in.cognito@example.com',
    }).expect(409);
    expect(await profileOf('only.in.cognito@example.com')).toBeUndefined();
  });

  it('saves nothing when the invite email cannot be sent', async () => {
    cognito.failSending = true;
    await invite({
      role: 'owner',
      fullName: 'Email Failed',
      email: 'email.failed@example.com',
    }).expect(503);
    expect(await profileOf('email.failed@example.com')).toBeUndefined();
    expect(cognito.has('email.failed@example.com')).toBe(false);
    const records = await db
      .select()
      .from(auditLog)
      .where(eq(auditLog.action, 'invite'));
    expect(
      records.some(
        (r) =>
          (r.details as { email?: string }).email ===
          'email.failed@example.com',
      ),
    ).toBe(false);
  });

  it('keeps the real answer when removing the Cognito account fails too', async () => {
    cognito.failDeleting = true;
    const res = await invite({
      role: 'trainer',
      trainerId: s.trainerOne.id,
      fullName: 'Undo Failed',
      email: 'undo.failed@example.com',
    }).expect(409);
    expect(res.body.message).toBe('This trainer already has an account');
    // The left-over account is what the log names for the developer to delete.
    expect(cognito.has('undo.failed@example.com')).toBe(true);
    expect(await profileOf('undo.failed@example.com')).toBeUndefined();
  });

  it('lets only the system admin invite, and never as a system admin (R14)', async () => {
    const body = {
      role: 'owner',
      fullName: 'Not Allowed',
      email: 'not.allowed@example.com',
    };
    await invite(body, s.token.owner).expect(403);
    await invite(body, s.token.one).expect(403);
    await request(server()).post('/members').send(body).expect(401);
    await invite({ ...body, role: 'system_admin' }).expect(400);
    expect(cognito.has('not.allowed@example.com')).toBe(false);
  });

  it('checks every box before reaching Cognito', async () => {
    const before = cognito.accounts.size;
    const good = {
      role: 'owner',
      fullName: 'Good Name',
      email: 'checked@example.com',
    };
    await invite({ ...good, fullName: 'K. Burke' }).expect(400);
    await invite({ ...good, email: 'not-an-email' }).expect(400);
    await invite({ ...good, role: 'trainer' }).expect(400);
    // Cognito takes at most 128 characters, so a longer email is refused here with a clear answer.
    await invite({ ...good, email: `${'a'.repeat(117)}@example.com` }).expect(
      400,
    );
    expect(cognito.accounts.size).toBe(before);
  });
});
