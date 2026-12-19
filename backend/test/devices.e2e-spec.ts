import type { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { devices } from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

describe('Devices (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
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
    ({ app, db } = await createTestApp());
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

  it('forgets a phone when its member turns push messages off or signs out', async () => {
    await request(server())
      .post('/devices/unregister')
      .set(as(s.token.owner))
      .send({ pushToken: phone.pushToken })
      .expect(204);
    expect(await row()).toBeUndefined();
  });

  it('forgets a visitor phone when push messages are turned off', async () => {
    await request(server()).post('/devices').send(phone).expect(204);
    await request(server())
      .post('/devices/unregister')
      .send({ pushToken: phone.pushToken })
      .expect(204);
    expect(await row()).toBeUndefined();
  });
});
