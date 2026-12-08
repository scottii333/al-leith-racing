import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

// Runs the whole server against the real practice database (npm run db:up first).
describe('Health (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health answers 200', () =>
    request(app.getHttpServer()).get('/health').expect(200));

  it('GET /ready reaches the database and answers 200', async () => {
    const res = await request(app.getHttpServer()).get('/ready').expect(200);
    // Only the state and the time taken: no database details for anyone who asks.
    expect(res.body.info).toEqual({
      database: { status: 'up', responseTime: expect.any(Number) },
    });
  });
});
