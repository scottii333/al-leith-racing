import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { daysFromToday } from './support/dates.js';
import type { Database } from '../src/database/database.js';
import { wins } from '../src/database/schema/index.js';
import { as, createTestApp } from './support/test-app.js';
import { seedStable } from './support/seed.js';

// Its own file, so these posts do not use up the 20 a minute that horses.e2e-spec.ts needs.
describe('Horse details (e2e, decision 0087)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const add = (token: string, body: Record<string, unknown>) =>
    request(server()).post('/horses').set(as(token)).send(body);
  const edit = (token: string, id: string, body: Record<string, unknown>) =>
    request(server()).patch(`/horses/${id}`).set(as(token)).send(body);

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'horse-details');
  });
  afterAll(() => app.close());

  it('sets breed, colour, sire and dam when adding, reads them back, trims them and clears them with null or by leaving them out', async () => {
    const details = {
      breed: 'Arabian',
      colour: 'Bay',
      sire: 'Dubai Millennium',
      dam: 'Colorado Dancer',
    };
    const { body: horse } = await add(s.token.one, {
      name: 'Detail Horse',
      ...details,
    }).expect(201);
    expect(horse).toMatchObject(details);
    const read = async (token: string, path: string) =>
      (await request(server()).get(path).set(as(token)).expect(200)).body;
    expect(await read(s.token.one, '/horses/detail-horse')).toMatchObject(
      details,
    );
    const list = await read(s.token.owner, '/horses');
    expect(
      list.items.find((h: { id: string }) => h.id === horse.id),
    ).toMatchObject(details);

    const trimmed = await edit(s.token.one, horse.id, {
      name: 'Detail Horse',
      breed: 'Quarter Horse',
      colour: '  Chestnut ',
      sire: ' Sire ',
      dam: ' Dam ',
    }).expect(200);
    expect(trimmed.body).toMatchObject({
      breed: 'Quarter Horse',
      colour: 'Chestnut',
      sire: 'Sire',
      dam: 'Dam',
    });

    const nulled = await edit(s.token.one, horse.id, {
      name: 'Detail Horse',
      breed: null,
      colour: null,
      sire: 'Sire',
      dam: null,
    }).expect(200);
    expect(nulled.body).toMatchObject({
      breed: null,
      colour: null,
      sire: 'Sire',
      dam: null,
    });
    const left = await edit(s.token.one, horse.id, {
      name: 'Detail Horse',
    }).expect(200);
    expect(left.body).toMatchObject({
      breed: null,
      colour: null,
      sire: null,
      dam: null,
    });
  });

  it('shows no details as null on a horse that never had any', async () => {
    const res = await request(server())
      .get(`/horses/${s.horseTwo.slug}`)
      .set(as(s.token.owner))
      .expect(200);
    expect(res.body).toMatchObject({
      breed: null,
      colour: null,
      sire: null,
      dam: null,
    });
  });

  it('refuses a breed outside the list and details that are blank, too long or not text, on adding and on editing', async () => {
    const { body: horse } = await add(s.token.two, {
      name: 'Strict Horse',
    }).expect(201);
    const bad = [
      { breed: 'Pony' },
      { breed: 'arabian' },
      { breed: '' },
      { colour: '' },
      { colour: '   ' },
      { colour: 'x'.repeat(41) },
      { sire: '   ' },
      { sire: 'x'.repeat(81) },
      { dam: '' },
      { dam: 'x'.repeat(81) },
      { colour: 7 },
    ];
    // Adding goes through trainer one and editing through trainer two, to stay under the posting limit.
    for (const extra of bad) {
      await add(s.token.one, { name: 'Strict Two', ...extra }).expect(400);
      await edit(s.token.two, horse.id, {
        name: 'Strict Horse',
        ...extra,
      }).expect(400);
    }
    await edit(s.token.two, horse.id, {
      name: 'Strict Horse',
      colour: 'x'.repeat(40),
      sire: 'y'.repeat(80),
      dam: 'z'.repeat(80),
    }).expect(200);
  });

  it('keeps the name rule for a horse with wins while its details change', async () => {
    const { body: horse } = await add(s.token.one, {
      name: 'Detailed Winner',
      breed: 'Thoroughbred',
    }).expect(201);
    await db.insert(wins).values({
      slug: 'horse-details-detailed-winner-win',
      horseId: horse.id,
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

    await edit(s.token.one, horse.id, {
      name: 'Other Winner',
      breed: 'Other',
      colour: 'Grey',
    }).expect(409);
    const ok = await edit(s.token.one, horse.id, {
      name: 'Detailed Winner',
      breed: 'Other',
      colour: 'Grey',
      sire: 'A Sire',
      dam: 'A Dam',
    }).expect(200);
    expect(ok.body).toMatchObject({
      name: 'Detailed Winner',
      breed: 'Other',
      colour: 'Grey',
      sire: 'A Sire',
      dam: 'A Dam',
    });
  });

  it('still refuses details from anyone but the trainer who added the horse', async () => {
    await edit(s.token.two, s.horseOne.id, {
      name: s.horseOne.name,
      colour: 'Bay',
    }).expect(404);
    await edit(s.token.owner, s.horseOne.id, {
      name: s.horseOne.name,
      colour: 'Bay',
    }).expect(403);
    await edit(s.token.admin, s.horseOne.id, {
      name: s.horseOne.name,
      colour: 'Bay',
    }).expect(403);
  });
});
