import type { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../src/database/database.js';
import {
  horses,
  raceEntries,
  updateComments,
  updates,
} from '../src/database/schema/index.js';
import { daysFromToday } from './support/dates.js';
import { seedStable } from './support/seed.js';
import { as, createTestApp } from './support/test-app.js';

// Comments, updates and wins are checked in their own files; this one holds the short boxes and the repeat post.
describe('Blocked words (e2e, decision 0116)', () => {
  let app: INestApplication<App>;
  let db: Database;
  let s: Awaited<ReturnType<typeof seedStable>>;
  const send = (method: 'post' | 'patch', path: string, body: object) =>
    request(app.getHttpServer())[method](path).set(as(s.token.one)).send(body);
  const refusal = (...fields: string[]) => ({
    statusCode: 400,
    error: 'Bad Request',
    message: 'Some words are not allowed. Change them and try again.',
    errorCode: 'words_not_allowed',
    fields,
  });

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
    s = await seedStable(db, 'words');
  });
  afterAll(async () => {
    await db.delete(updates).where(eq(updates.trainerId, s.accounts.one.id));
    await app.close();
  });

  it('refuses a horse whose name or details hold one, names each box, and saves nothing', async () => {
    const added = await send('post', '/horses', {
      name: 'Shitty Star',
      sire: 'Test Sire',
      dam: 'Old Slut',
    }).expect(400);
    expect(added.body).toEqual(refusal('name', 'dam'));
    const edited = await send('patch', `/horses/${s.horseOne.id}`, {
      name: s.horseOne.name,
      sire: 'Shitty Sire',
    }).expect(400);
    expect(edited.body).toEqual(refusal('sire'));
    const mine = await db
      .select({ name: horses.name, sire: horses.sire })
      .from(horses)
      .where(eq(horses.addedBy, s.accounts.one.id));
    expect(mine).toEqual([{ name: s.horseOne.name, sire: null }]);
  });

  it('refuses a race whose words hold one, on adding and editing, and saves nothing', async () => {
    const race = {
      horseId: s.horseOne.id,
      raceName: 'Test Stakes',
      racecourse: 'Meydan',
      raceDate: daysFromToday(7),
    };
    const rude = { ...race, raceName: 'Shitty Stakes' };
    const refused = await send('post', '/race-entries', rude).expect(400);
    expect(refused.body).toEqual(refusal('raceName'));
    const { body: entry } = await send('post', '/race-entries', race).expect(
      201,
    );
    const edited = await send(
      'patch',
      `/race-entries/${entry.id}`,
      rude,
    ).expect(400);
    expect(edited.body).toEqual(refusal('raceName'));
    const mine = await db
      .select({ raceName: raceEntries.raceName })
      .from(raceEntries)
      .where(eq(raceEntries.trainerId, s.accounts.one.id));
    expect(mine).toEqual([{ raceName: 'Test Stakes' }]);
  });

  it('still answers the first comment when it is sent again after the list has grown', async () => {
    const [update] = await db
      .insert(updates)
      .values({
        trainerId: s.accounts.one.id,
        horseId: s.horseOne.id,
        postedBy: s.accounts.one.id,
      })
      .returning();
    const clientId = '0193b6a2-7c1e-7d3a-9f00-bbbbbbbbbbbb';
    // Saved straight in the database, as if it was posted before the word was on the list.
    const [first] = await db
      .insert(updateComments)
      .values({
        updateId: update!.id,
        profileId: s.accounts.one.id,
        body: 'Shit',
        clientId,
      })
      .returning();
    const again = await send('post', `/updates/${update!.id}/comments`, {
      body: 'Shit',
      clientId,
    }).expect(201);
    expect(again.body.id).toBe(first!.id);
  });
});
