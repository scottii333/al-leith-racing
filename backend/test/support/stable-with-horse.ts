import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import type { Database } from '../../src/database/database.js';
import { updates } from '../../src/database/schema/index.js';
import { daysFromToday } from './dates.js';
import type { seedStable } from './seed.js';
import { as } from './test-app.js';

// A new horse with a race and an update, and a like from the owner on that update, for tests of what a removal hides.
export async function horseWithRaceAndUpdate(
  app: INestApplication<App>,
  db: Database,
  s: Awaited<ReturnType<typeof seedStable>>,
  name: string,
) {
  const server = app.getHttpServer();
  const horse = (
    await request(server)
      .post('/horses')
      .set(as(s.token.one))
      .send({ name })
      .expect(201)
  ).body as { id: string; slug: string };
  const race = (
    await request(server)
      .post('/race-entries')
      .set(as(s.token.one))
      .send({
        horseId: horse.id,
        raceName: `${name} Stakes`,
        racecourse: 'Meydan',
        raceDate: daysFromToday(9),
      })
      .expect(201)
  ).body as { id: string };
  // Posting needs the file storage (S3), so the update is written straight into the database.
  await request(server)
    .post('/updates/seen')
    .set(as(s.token.owner))
    .expect(204);
  const [update] = await db
    .insert(updates)
    .values({
      trainerId: s.accounts.one.id,
      horseId: horse.id,
      postedBy: s.accounts.one.id,
    })
    .returning({ id: updates.id });
  await request(server)
    .put(`/updates/${update!.id}/like`)
    .set(as(s.token.owner))
    .expect(204);
  return { horse, race, updateId: update!.id };
}
