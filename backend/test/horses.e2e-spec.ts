import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { uaeYear } from '../src/common/uae-date.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

describe('Horses (e2e)', () => {
  let app: INestApplication<App>;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();

  beforeAll(async () => {
    const created = await createTestApp();
    app = created.app;
    s = await seedStable(created.db, 'horses');
  });
  afterAll(() => app.close());

  it('shows a trainer only their own horses, and owners every horse (R3)', async () => {
    const own = await request(server())
      .get('/horses')
      .set(as(s.token.one))
      .expect(200);
    expect(own.body.items.map((h: { id: string }) => h.id)).toEqual([
      s.horseOne.id,
    ]);

    const all = await request(server())
      .get('/horses')
      .set(as(s.token.owner))
      .expect(200);
    const ids = all.body.items.map((h: { id: string }) => h.id);
    expect(ids).toEqual(expect.arrayContaining([s.horseOne.id, s.horseTwo.id]));
    const one = all.body.items.find(
      (h: { id: string }) => h.id === s.horseOne.id,
    );
    expect(one.trainers).toEqual([
      { id: s.accounts.one.id, fullName: 'Horses Trainer One' },
    ]);
  });

  it("answers 'not found' for another trainer's horse", async () => {
    await request(server())
      .get(`/horses/${s.horseTwo.slug}`)
      .set(as(s.token.one))
      .expect(404);
    await request(server())
      .get(`/horses/${s.horseTwo.slug}`)
      .set(as(s.token.owner))
      .expect(200);
  });

  it('lets a trainer add a horse, tidied and linked to them (R9)', async () => {
    const res = await request(server())
      .post('/horses')
      .set(as(s.token.one))
      .send({
        name: '  Silver   Arrow ',
        sex: 'filly',
        foaledYear: uaeYear() - 3,
      })
      .expect(201);
    expect(res.body).toMatchObject({
      slug: 'silver-arrow',
      name: 'Silver Arrow',
      sex: 'filly',
      trainers: [{ id: s.accounts.one.id }],
    });
  });

  it('refuses a name already in the stable, whatever the capitals (R9)', () =>
    request(server())
      .post('/horses')
      .set(as(s.token.two))
      .send({ name: 'SILVER ARROW' })
      .expect(409));

  it('refuses a name with numbers and a year foaled that is not real (R9)', async () => {
    await request(server())
      .post('/horses')
      .set(as(s.token.one))
      .send({ name: 'Horse 7' })
      .expect(400);
    await request(server())
      .post('/horses')
      .set(as(s.token.one))
      .send({ name: 'Old Timer', foaledYear: 1950 })
      .expect(400);
  });

  it('refuses owners and the admin adding horses', async () => {
    await request(server())
      .post('/horses')
      .set(as(s.token.owner))
      .send({ name: 'Owner Horse' })
      .expect(403);
    await request(server())
      .post('/horses')
      .set(as(s.token.admin))
      .send({ name: 'Admin Horse' })
      .expect(403);
  });
});
