import type { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  contentHorses,
  horses,
  notifications,
  updates,
  wins,
} from '../src/database/schema/index.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';
import { horseWithRaceAndUpdate } from './support/stable-with-horse.js';
import { as, createTestApp } from './support/test-app.js';

// Decisions 0077 and 0091: a removed horse leaves every list and count with its races, its updates stay, and nobody is told.
describe('Removing a horse hides it and its races, and keeps its updates (e2e)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const get = (token: string, path: string) =>
    request(server()).get(path).set(as(token)).expect(200);
  const ids = (res: { body: { items: { id: string }[] } }) =>
    res.body.items.map((item) => item.id);
  const notices = async (token: string) =>
    JSON.stringify((await get(token, '/notifications?limit=50')).body);
  const unseen = async () =>
    (await get(s.token.owner, '/updates/unseen-count')).body.count as number;

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'hrem');
  });
  afterAll(() => app.close());

  it('hides the horse and its races from everyone, keeps its update, tells nobody, and brings it all back on restore', async () => {
    const { horse, race, updateId } = await horseWithRaceAndUpdate(
      app,
      db,
      s,
      'Vanishing Horse',
    );
    const own = `trainerId=${s.accounts.one.id}`;
    const shown = async () => ({
      trainerHorses: ids(await get(s.token.one, '/horses')).includes(horse.id),
      ownerHorses: ids(await get(s.token.owner, '/horses')).includes(horse.id),
      trainerRaces: ids(
        await get(s.token.one, '/race-entries?limit=50'),
      ).includes(race.id),
      ownerRaces: ids(
        await get(s.token.owner, `/race-entries?limit=50&${own}`),
      ).includes(race.id),
      feed: ids(await get(s.token.owner, `/updates?limit=50&${own}`)).includes(
        updateId,
      ),
    });
    const everything = {
      trainerHorses: true,
      ownerHorses: true,
      trainerRaces: true,
      ownerRaces: true,
      feed: true,
    };
    // The update is about the horse's trainer, not the horse, so it stays (decision 0091).
    const afterRemoval = {
      trainerHorses: false,
      ownerHorses: false,
      trainerRaces: false,
      ownerRaces: false,
      feed: true,
    };

    expect(await shown()).toEqual(everything);
    expect(await unseen()).toBe(1);
    // The owner was told about the horse and the race, and the trainer about the owner's like.
    expect(await notices(s.token.owner)).toContain('Vanishing Horse');
    expect(await notices(s.token.one)).toContain('Vanishing Horse');
    const noticesBefore = (await db.select().from(notifications)).length;

    await request(server())
      .delete(`/horses/${horse.id}`)
      .set(as(s.token.one))
      .expect(204);

    expect(await shown()).toEqual(afterRemoval);
    expect(await unseen()).toBe(1);
    const stillThere = (
      await get(s.token.owner, `/updates?limit=50&${own}`)
    ).body.items.find((item: { id: string }) => item.id === updateId);
    expect(stillThere.horse).toBeNull();
    for (const token of [s.token.one, s.token.owner, s.token.admin])
      expect(await notices(token)).not.toContain('Vanishing Horse');
    // The unread number counts only what the list shows.
    const unread = (await get(s.token.owner, '/notifications/unread-count'))
      .body;
    const list = (await get(s.token.owner, '/notifications?limit=50')).body;
    expect(unread.count).toBe(
      list.items.filter((n: { readAt: unknown }) => n.readAt === null).length,
    );
    // Nothing is sent and nothing is erased.
    expect((await db.select().from(notifications)).length).toBe(noticesBefore);
    const [row] = await db
      .select({ deletedAt: horses.deletedAt })
      .from(horses)
      .where(eq(horses.id, horse.id));
    expect(row!.deletedAt).not.toBeNull();

    // Only the system admin brings it back, with its races and the owner's like.
    await request(server())
      .post(`/horses/${horse.id}/restore`)
      .set(as(s.token.admin))
      .expect(204);
    expect(await shown()).toEqual(everything);
    expect(await unseen()).toBe(1);
    expect(await notices(s.token.owner)).toContain('Vanishing Horse');
    expect(await notices(s.token.one)).toContain('Vanishing Horse');
    expect((await db.select().from(notifications)).length).toBe(noticesBefore);
    await db.delete(updates).where(eq(updates.id, updateId));
  });

  it('never changes a public win when a trainer removes or renames the horse of the same name (decision 0063)', async () => {
    const horse = (
      await request(server())
        .post('/horses')
        .set(as(s.token.one))
        .send({ name: 'Famous Winner' })
        .expect(201)
    ).body as { id: string; slug: string };
    const [publicHorse] = await db
      .insert(contentHorses)
      .values({ slug: 'famous-winner', name: 'Famous Winner' })
      .returning();
    await db.insert(wins).values({
      slug: 'hrem-famous-winner-win',
      horseId: publicHorse!.id,
      raceDate: daysFromToday(-10),
      country: 'uae',
      raceNameEn: 'Test Stakes',
      raceNameAr: 'سباق تجريبي',
      racecourseEn: 'Meydan',
      racecourseAr: 'ميدان',
      categoryEn: 'Group 3 · UAE',
      categoryAr: 'الفئة الثالثة · الإمارات',
      reportEn: 'Won over 1,200m on dirt.',
      reportAr: 'فاز على مسافة 1200 متر على المضمار الرملي.',
    });

    await request(server())
      .patch(`/horses/${horse.id}`)
      .set(as(s.token.one))
      .send({ name: 'Renamed Winner' })
      .expect(200);
    await request(server())
      .delete(`/horses/${horse.id}`)
      .set(as(s.token.one))
      .expect(204);

    const [publicWin] = await db
      .select({ slug: contentHorses.slug, name: contentHorses.name })
      .from(wins)
      .innerJoin(contentHorses, eq(wins.horseId, contentHorses.id))
      .where(eq(wins.slug, 'hrem-famous-winner-win'));
    expect(publicWin).toEqual({ slug: 'famous-winner', name: 'Famous Winner' });
    await request(server())
      .get(`/horses/${horse.slug}`)
      .set(as(s.token.owner))
      .expect(404);
  });
});
