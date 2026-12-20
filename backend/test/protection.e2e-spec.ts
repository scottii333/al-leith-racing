import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { updates } from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

describe('Rate limits, security headers and the address list (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'limits');
  });
  afterAll(() => app.close());

  it('sends the security headers on every answer, errors included (OWASP API8)', async () => {
    for (const path of ['/health', '/me']) {
      const res = await request(server()).get(path);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['strict-transport-security']).toContain('max-age=');
      expect(res.headers['x-powered-by']).toBeUndefined();
    }
  });

  it('refuses a JSON body over 100 kb before anything reads it, and takes one just under (OWASP API4)', async () => {
    const body = (size: number) => ({ pushToken: 'x'.repeat(size) });
    await request(server())
      .post('/devices')
      .send(body(101 * 1024))
      .expect(413);
    const small = await request(server())
      .post('/devices')
      .send(body(90 * 1024));
    expect(small.status).toBe(400);
  });

  it('answers no browser from another website while no website is listed', async () => {
    const res = await request(server())
      .get('/content')
      .set('Origin', 'https://elsewhere.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('stops a member posting too fast, without slowing anyone else (OWASP API6)', async () => {
    const [update] = await db
      .insert(updates)
      .values({
        trainerId: s.accounts.one.id,
        horseId: s.horseOne.id,
        postedBy: s.accounts.one.id,
      })
      .returning();
    const comment = (token: string) =>
      request(server())
        .post(`/updates/${update!.id}/comments`)
        .set(as(token))
        .send({ body: 'Looks well' });
    for (let i = 0; i < 20; i++) await comment(s.token.owner).expect(201);
    const refused = await comment(s.token.owner).expect(429);
    expect(refused.headers['retry-after']).toBeDefined();
    await comment(s.token.admin).expect(201);
  });

  it('stops liking and unliking in a loop (30 a minute each)', async () => {
    const [update] = await db
      .insert(updates)
      .values({
        trainerId: s.accounts.one.id,
        horseId: s.horseOne.id,
        postedBy: s.accounts.one.id,
      })
      .returning();
    const like = () =>
      request(server())
        .put(`/updates/${update!.id}/like`)
        .set(as(s.token.admin));
    for (let i = 0; i < 30; i++) await like().expect(204);
    await like().expect(429);
  });

  it('never rate limits the health checks AWS asks every few seconds', async () => {
    for (let i = 0; i < 130; i++)
      await request(server()).get('/health').expect(200);
  });

  it('lists every address for developers, with the input checks (OWASP API9)', async () => {
    const res = await request(server()).get('/docs-json').expect(200);
    expect(Object.keys(res.body.paths)).toEqual(
      expect.arrayContaining([
        '/horses',
        '/content',
        '/members/{id}/name',
        '/audit-log',
      ]),
    );
    expect(JSON.stringify(res.body.paths['/horses'].post)).toContain(
      'requestBody',
    );
  });
});
