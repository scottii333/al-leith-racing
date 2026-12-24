import type { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { devices } from '../src/database/schema/index.js';
import type { FakePushSender } from './support/fake-push-sender.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

describe('Devices (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let push: FakePushSender;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const phone = {
    platform: 'ios',
    pushToken: 'ab'.repeat(32),
    language: 'ar',
  };
  const row = async () =>
    (
      await db
        .select()
        .from(devices)
        .where(eq(devices.pushToken, phone.pushToken))
    )[0];

  beforeAll(async () => {
    ({ app, db, push } = await createTestApp());
    s = await seedStable(db, 'phones');
  });
  afterAll(() => app.close());

  it("registers a visitor's phone without signing in (new wins only, R10)", async () => {
    await request(server()).post('/devices').send(phone).expect(204);
    expect(await row()).toMatchObject({ profileId: null, language: 'ar' });
  });

  it('links the same phone to the member who signs in on it, once', async () => {
    await request(server())
      .post('/devices')
      .set(as(s.token.owner))
      .send(phone)
      .expect(204);
    expect(await row()).toMatchObject({ profileId: s.accounts.owner.id });
    expect(
      await db
        .select()
        .from(devices)
        .where(eq(devices.pushToken, phone.pushToken)),
    ).toHaveLength(1);
  });

  it('refuses a wrong pass and an unknown platform', async () => {
    await request(server())
      .post('/devices')
      .set(as('nobody'))
      .send(phone)
      .expect(401);
    await request(server())
      .post('/devices')
      .send({ ...phone, platform: 'windows' })
      .expect(400);
  });

  it('refuses a push address that is not one of Apple or Google', async () => {
    await request(server())
      .post('/devices')
      .send({ ...phone, pushToken: 'not a token' })
      .expect(400);
    await request(server())
      .post('/devices')
      .send({ ...phone, platform: 'android', pushToken: 'ab'.repeat(32) + '!' })
      .expect(400);
    await request(server())
      .post('/devices/unregister')
      .send({ pushToken: 'x'.repeat(5000) })
      .expect(400);
  });

  it("never lets a visitor or another member unlink or silence a member's phone", async () => {
    await request(server()).post('/devices').send(phone).expect(204);
    await request(server())
      .post('/devices/unregister')
      .send({ pushToken: phone.pushToken })
      .expect(204);
    await request(server())
      .post('/devices/unregister')
      .set(as(s.token.one))
      .send({ pushToken: phone.pushToken })
      .expect(204);
    expect(await row()).toMatchObject({ profileId: s.accounts.owner.id });
  });

  it('forgets a phone, here and at SNS, when its member turns push messages off or signs out', async () => {
    await db
      .update(devices)
      .set({ snsEndpoint: 'endpoint:signed-out' })
      .where(eq(devices.pushToken, phone.pushToken));
    expect(push.forgotten).toEqual([]);
    await request(server())
      .post('/devices/unregister')
      .set(as(s.token.owner))
      .send({ pushToken: phone.pushToken })
      .expect(204);
    expect(await row()).toBeUndefined();
    expect(push.forgotten).toEqual(['endpoint:signed-out']);
  });

  it('forgets a visitor phone when push messages are turned off', async () => {
    await request(server()).post('/devices').send(phone).expect(204);
    await request(server())
      .post('/devices/unregister')
      .send({ pushToken: phone.pushToken })
      .expect(204);
    expect(await row()).toBeUndefined();
  });

  describe('with the install key', () => {
    const installKey = '1a'.repeat(32);
    const keyed = { ...phone, pushToken: 'cd'.repeat(32), installKey };
    const owned = async () =>
      (
        await db
          .select()
          .from(devices)
          .where(eq(devices.pushToken, keyed.pushToken))
      )[0];
    const signIn = (token: string, body: object) =>
      request(server()).post('/devices').set(as(token)).send(body).expect(204);
    const forget = (body: object) =>
      request(server()).post('/devices/unregister').send(body).expect(204);

    beforeEach(async () => {
      await db.delete(devices).where(eq(devices.pushToken, keyed.pushToken));
      await signIn(s.token.owner, keyed);
    });

    it('stores only a hash of the key', async () => {
      const row = await owned();
      expect(row?.installKeyHash).toMatch(/^[0-9a-f]{64}$/);
      expect(row?.installKeyHash).not.toBe(installKey);
    });

    it('never lets another member take over a phone by knowing its push address', async () => {
      await signIn(s.token.one, { ...keyed, installKey: '2b'.repeat(32) });
      await signIn(s.token.one, { ...keyed, installKey: undefined });
      expect(await owned()).toMatchObject({ profileId: s.accounts.owner.id });
    });

    it('hands the phone to the next member who signs in on it', async () => {
      await signIn(s.token.one, keyed);
      expect(await owned()).toMatchObject({ profileId: s.accounts.one.id });
    });

    it('unlinks a member from their own phone after sign-out, with no pass', async () => {
      await request(server()).post('/devices').send(keyed).expect(204);
      expect(await owned()).toMatchObject({ profileId: null });
    });

    it('forgets the phone with the key alone, and not with another', async () => {
      await forget({
        pushToken: keyed.pushToken,
        installKey: '2b'.repeat(32),
      });
      expect(await owned()).toBeDefined();
      await forget({ pushToken: keyed.pushToken, installKey });
      expect(await owned()).toBeUndefined();
    });
  });
});
