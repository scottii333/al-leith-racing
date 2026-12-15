import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { as, createTestApp } from './support/test-app.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';

describe('Wins (e2e)', () => {
  let app: INestApplication<App>;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const win = (fields: Record<string, unknown> = {}) => ({
    slug: 'test-stakes-win',
    horseId: s.horseOne.id,
    trainerIds: [s.trainerOne.id],
    raceDate: daysFromToday(-10),
    country: 'uae',
    grade: 'G3',
    winningTime: '1:12.90',
    raceNameEn: 'Test Stakes',
    raceNameAr: 'سباق تجريبي',
    racecourseEn: 'Meydan',
    racecourseAr: 'ميدان',
    categoryEn: 'Group 3 · UAE',
    categoryAr: 'الفئة الثالثة · الإمارات',
    distanceEn: '1,200m',
    distanceAr: '1200 متر',
    reportEn: 'Won over 1,200m on dirt.',
    reportAr: 'فاز على مسافة 1200 متر على المضمار الرملي.',
    ...fields,
  });
  const add = (token: string, fields?: Record<string, unknown>) =>
    request(server()).post('/wins').set(as(token)).send(win(fields));

  beforeAll(async () => {
    const created = await createTestApp();
    app = created.app;
    s = await seedStable(created.db, 'wins');
  });
  afterAll(() => app.close());

  it('lets the admin add a win, in both languages, with its trainers', async () => {
    const res = await add(s.token.admin).expect(201);
    expect(res.body).toMatchObject({
      slug: 'test-stakes-win',
      raceNameAr: 'سباق تجريبي',
      horse: { slug: s.horseOne.slug },
      trainers: [{ id: s.trainerOne.id }],
    });
  });

  it('shows wins to visitors without signing in (public facts)', async () => {
    const list = await request(server()).get('/wins').expect(200);
    expect(list.body.items.map((w: { slug: string }) => w.slug)).toContain(
      'test-stakes-win',
    );
    await request(server()).get('/wins/test-stakes-win').expect(200);
  });

  it('tells every member about the new win, but not the admin who added it (R10)', async () => {
    for (const token of [s.token.owner, s.token.one, s.token.two]) {
      const res = await request(server())
        .get('/notifications')
        .set(as(token))
        .expect(200);
      expect(res.body.items[0]).toMatchObject({
        kind: 'newWin',
        win: { slug: 'test-stakes-win' },
      });
    }
    const admin = await request(server())
      .get('/notifications')
      .set(as(s.token.admin))
      .expect(200);
    expect(admin.body.items).toEqual([]);
  });

  it('refuses anyone but the admin adding a win', async () => {
    await request(server())
      .post('/wins')
      .send(win({ slug: 'visitor-win' }))
      .expect(401);
    await add(s.token.owner, { slug: 'owner-win' }).expect(403);
    await add(s.token.one, { slug: 'trainer-win' }).expect(403);
  });

  it('refuses a taken link, a future date, half-translated words and an unknown horse (R15, R16)', async () => {
    await add(s.token.admin).expect(409);
    await add(s.token.admin, {
      slug: 'future-win',
      raceDate: daysFromToday(1),
    }).expect(400);
    await add(s.token.admin, {
      slug: 'half-win',
      jockeyEn: 'Test Jockey',
    }).expect(400);
    await add(s.token.admin, {
      slug: 'lost-win',
      // A fixed id no seed can make, so the horse is always unknown.
      horseId: '00000000-0000-4000-8000-000000000000',
    }).expect(400);
  });

  it('lists newest first, page by page', async () => {
    await add(s.token.admin, {
      slug: 'older-win',
      raceDate: daysFromToday(-40),
    }).expect(201);
    const first = await request(server()).get('/wins?limit=1').expect(200);
    expect(first.body.next).not.toBeNull();
    const rest = await request(server())
      .get('/wins')
      .query({ limit: 50, after: first.body.next })
      .expect(200);
    const slugs = rest.body.items.map((w: { slug: string }) => w.slug);
    expect(slugs).toContain('older-win');
    expect(slugs).not.toContain(first.body.items[0].slug);
  });

  it('lets the admin hide a win, which also leaves every notification', async () => {
    const { body } = await request(server()).get('/wins/test-stakes-win');
    await request(server())
      .delete(`/wins/${body.id}`)
      .set(as(s.token.owner))
      .expect(403);
    await request(server())
      .delete(`/wins/${body.id}`)
      .set(as(s.token.admin))
      .expect(204);
    await request(server()).get('/wins/test-stakes-win').expect(404);
    const res = await request(server())
      .get('/notifications')
      .set(as(s.token.owner));
    expect(
      res.body.items.map((n: { win: { slug: string } | null }) => n.win?.slug),
    ).not.toContain('test-stakes-win');
  });
});
