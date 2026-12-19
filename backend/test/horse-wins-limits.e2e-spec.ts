import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import { horseWins } from '../src/database/schema/index.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';
import { as, createTestApp } from './support/test-app.js';

// Its own file, so these posts do not use up the 20 a minute that horse-wins.e2e-spec.ts needs.
describe("Limits on a trainer's wins (e2e, decision 0088)", () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  let late: Awaited<ReturnType<typeof seedStable>>;
  let busy: Awaited<ReturnType<typeof seedStable>>;
  const server = () => app.getHttpServer();
  const win = (n: number, change: Record<string, unknown> = {}) => ({
    raceName: `Test race ${n}`,
    racecourse: 'Meydan',
    country: 'AE',
    raceDate: daysFromToday(-n),
    ...change,
  });
  const add = (token: string, horseId: string, body: object) =>
    request(server()).post(`/horses/${horseId}/wins`).set(as(token)).send(body);
  const edit = (token: string, id: string, body: object) =>
    request(server()).patch(`/horse-wins/${id}`).set(as(token)).send(body);

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'horse-wins-input');
    late = await seedStable(db, 'horse-wins-rules', { rulesAgreed: false });
    busy = await seedStable(db, 'horse-wins-busy');
  });
  afterAll(() => app.close());

  it('refuses bad input with 400: missing facts, long words, an unknown country, a future date, a bad time', async () => {
    for (const change of [
      { raceName: undefined },
      { racecourse: '  ' },
      { country: 'uae' },
      { raceDate: daysFromToday(1) },
      { level: 'Group 2' },
      { winningTime: '1:72.00' },
      { odds: '5-1' },
      { metres: 100 },
      { fieldSize: 1 },
      { report: 'x'.repeat(2001) },
    ])
      await add(s.token.one, s.horseOne.id, win(5, change)).expect(400);
    await request(server())
      .post('/horses/not-an-id/wins')
      .set(as(s.token.one))
      .send(win(5))
      .expect(400);
  });

  it('holds at most 200 wins for a horse: the next one answers 409, and a removed win frees a place', async () => {
    const ids = await db
      .insert(horseWins)
      .values(
        Array.from({ length: 200 }, (_, n) => ({
          horseId: s.horseTwo.id,
          addedBy: s.accounts.two.id,
          raceName: `Race ${n}`,
          racecourse: 'Meydan',
          country: 'AE',
          raceDate: new Date(Date.UTC(2000, 0, 1 + n))
            .toISOString()
            .slice(0, 10),
        })),
      )
      .returning({ id: horseWins.id });
    await add(s.token.two, s.horseTwo.id, win(16)).expect(409);
    await request(server())
      .delete(`/horse-wins/${ids[0]!.id}`)
      .set(as(s.token.two))
      .expect(204);
    await add(s.token.two, s.horseTwo.id, win(16)).expect(201);
    await request(server())
      .post(`/horse-wins/${ids[0]!.id}/restore`)
      .set(as(s.token.admin))
      .expect(409);
  });

  it('asks a member who has not agreed to the community rules to agree first, for adding and editing, but never for reading or removing', async () => {
    const [mine] = await db
      .insert(horseWins)
      .values({
        horseId: late.horseOne.id,
        addedBy: late.accounts.one.id,
        raceName: 'Old win',
        racecourse: 'Meydan',
        country: 'AE',
        raceDate: daysFromToday(-20),
      })
      .returning();
    const refusal = {
      statusCode: 403,
      error: 'Forbidden',
      message: 'Agree to the community rules first',
      errorCode: 'community_rules_not_agreed',
    };
    expect(
      (await add(late.token.one, late.horseOne.id, win(17)).expect(403)).body,
    ).toEqual(refusal);
    expect(
      (await edit(late.token.one, mine!.id, win(20)).expect(403)).body,
    ).toEqual(refusal);
    await request(server())
      .get(`/horses/${late.horseOne.slug}/wins`)
      .set(as(late.token.one))
      .expect(200);
    await request(server())
      .delete(`/horse-wins/${mine!.id}`)
      .set(as(late.token.one))
      .expect(204);
  });

  it('limits adding wins to 20 a minute for one trainer', async () => {
    const statuses: number[] = [];
    for (let n = 1; n <= 21; n += 1)
      statuses.push(
        (await add(busy.token.one, busy.horseOne.id, win(n))).status,
      );
    expect(statuses.slice(0, 20).every((status) => status === 201)).toBe(true);
    expect(statuses[20]).toBe(429);
  });
});
