import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

describe('Trainers (e2e)', () => {
  let app: INestApplication<App>;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();

  beforeAll(async () => {
    const created = await createTestApp();
    app = created.app;
    s = await seedStable(created.db, 'team');
  });
  afterAll(() => app.close());

  it('shows the team to visitors, with team facts only', async () => {
    const res = await request(server()).get('/trainers').expect(200);
    const one = res.body.items.find(
      (t: { slug: string }) => t.slug === s.trainerOne.slug,
    );
    expect(one).toEqual({
      id: s.trainerOne.id,
      slug: s.trainerOne.slug,
      fullName: s.trainerOne.fullName,
      country: 'uae',
      knownFor: null,
    });
  });

  it('opens one trainer by link, and answers 404 for an unknown one', async () => {
    await request(server()).get(`/trainers/${s.trainerTwo.slug}`).expect(200);
    await request(server()).get('/trainers/nobody-here').expect(404);
  });
});
