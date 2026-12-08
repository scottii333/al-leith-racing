import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

describe('Sign-in (e2e)', () => {
  describe('before Cognito is set up', () => {
    let app: INestApplication<App>;
    beforeAll(async () => ({ app } = await createTestApp({ signIn: false })));
    afterAll(() => app.close());

    it('refuses every pass, so no address is open by mistake', () =>
      request(app.getHttpServer())
        .get('/horses')
        .set(as('anyone'))
        .expect(401));

    it('keeps the health checks open', () =>
      request(app.getHttpServer()).get('/health').expect(200));
  });

  describe('with a pass', () => {
    let app: INestApplication<App>;
    let s: Awaited<ReturnType<typeof seedStable>>;
    beforeAll(async () => {
      const created = await createTestApp();
      app = created.app;
      s = await seedStable(created.db, 'auth');
    });
    afterAll(() => app.close());

    it('lets a member in', () =>
      request(app.getHttpServer())
        .get('/horses')
        .set(as(s.token.owner))
        .expect(200));

    it('refuses no pass, an unknown account, a removed account and an account without a member role (R2)', async () => {
      const server = app.getHttpServer();
      await request(server).get('/horses').expect(401);
      await request(server).get('/horses').set(as('nobody')).expect(401);
      await request(server).get('/horses').set(as(s.token.removed)).expect(401);
      await request(server).get('/horses').set(as(s.token.user)).expect(401);
    });
  });
});
