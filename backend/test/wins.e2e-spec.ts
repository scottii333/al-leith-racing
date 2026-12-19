import type { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { wins, winTrainers } from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';

// The public wins stay readable by address until the app reads them from GET /content (slice B7 removes these two).
// Adding, hiding and bringing back are the admin routes, tested in content-wins.e2e-spec.ts.
describe('Public wins (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const insert = async (slug: string, raceDate: string) => {
    const [row] = await db
      .insert(wins)
      .values({
        slug,
        horseId: s.publicHorse.id,
        raceDate,
        country: 'uae',
        raceNameEn: `Race ${slug}`,
        raceNameAr: 'سباق',
        racecourseEn: 'Meydan',
        racecourseAr: 'ميدان',
        categoryEn: 'Group 3',
        categoryAr: 'الفئة الثالثة',
        reportEn: 'Won.',
        reportAr: 'فاز.',
      })
      .returning();
    await db
      .insert(winTrainers)
      .values({ winId: row!.id, trainerId: s.teamOne.id });
    return row!;
  };

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'wins');
    await insert('public-win', daysFromToday(-10));
    await insert('older-win', daysFromToday(-40));
  });
  afterAll(() => app.close());

  it('shows a win to visitors without signing in, with its horse and trainers', async () => {
    const res = await request(server()).get('/wins/public-win').expect(200);
    expect(res.body).toMatchObject({
      slug: 'public-win',
      raceNameAr: 'سباق',
      horse: { slug: s.publicHorse.slug },
      trainers: [{ id: s.teamOne.id }],
    });
  });

  it('lists newest first, page by page', async () => {
    const slugs: string[] = [];
    let after: string | undefined;
    do {
      const page = await request(server())
        .get('/wins')
        .query({ limit: 1, ...(after && { after }) })
        .expect(200);
      slugs.push(...page.body.items.map((w: { slug: string }) => w.slug));
      after = page.body.next ?? undefined;
    } while (after);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.indexOf('public-win')).toBeGreaterThanOrEqual(0);
    expect(slugs.indexOf('public-win')).toBeLessThan(
      slugs.indexOf('older-win'),
    );
  });

  it('leaves a hidden win out of the list and its address', async () => {
    await db
      .update(wins)
      .set({ deletedAt: new Date() })
      .where(eq(wins.slug, 'older-win'));
    await request(server()).get('/wins/older-win').expect(404);
    const res = await request(server()).get('/wins?limit=50').expect(200);
    expect(res.body.items.map((w: { slug: string }) => w.slug)).not.toContain(
      'older-win',
    );
  });

  it('no longer answers the old admin addresses, even for the admin', async () => {
    const admin = as(s.token.admin);
    await request(server()).post('/wins').set(admin).send({}).expect(404);
    await request(server()).delete('/wins/anything').set(admin).expect(404);
    await request(server())
      .post('/wins/anything/restore')
      .set(admin)
      .expect(404);
  });
});
