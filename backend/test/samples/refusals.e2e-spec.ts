import { eq, sql } from 'drizzle-orm';
import {
  contentHorses,
  DAILY_UPLOAD_FILES,
  dailyUploads,
  horses,
  updates,
  wins,
} from '../../src/database/schema/index.js';
import { MAX_CONTENT_HORSES } from '../../src/content/horses/content-horses.schemas.js';
import { HORSES_PER_DAY } from '../../src/notifications/flood-limit.js';
import { CONTENT, seedSampleContent } from './sample-content.js';
import { startSampleServer, type SampleServer } from './sample-server.js';
import { PEOPLE } from './sample-stable.js';
import { daysBefore, testId } from './steady.js';

const BASE = '/admin/content';
const by = 'admin';
const NEW_WIN = {
  horseId: CONTENT.fullHorse,
  trainerIds: [],
  raceDate: '2026-02-14',
  country: 'uae',
  raceNameEn: 'The Sample Cup',
  racecourseEn: 'Meydan',
  categoryEn: 'Group 2',
  reportEn: 'The same win again.',
};

// One real refusal for every code the app looks for, each saved under its code.
describe.skipIf(process.env.TEST_AS_APP_ROLE)('samples: refusals', () => {
  let server: SampleServer;

  beforeAll(async () => {
    server = await startSampleServer();
    await seedSampleContent(server.db);
  });
  afterAll(() => server.stop());

  it('refuses a content change with its own code', async () => {
    const { take, translator, storage } = server;
    const horses = `${BASE}/horses` as const;
    const trainers = `${BASE}/trainers` as const;
    await take('version_conflict', `PATCH ${horses}/${CONTENT.spareHorse}`, {
      by,
      body: { name: 'Spare Sun', bredIn: null, expectedVersion: 7 },
      status: 409,
    });
    await take('name_taken', `POST ${horses}`, {
      by,
      body: { name: 'Public Star', bredIn: null },
      status: 409,
    });
    await take('horse_in_use', `DELETE ${horses}/${CONTENT.fullHorse}`, {
      by,
      status: 409,
    });
    await take('win_exists', `POST ${BASE}/wins`, {
      by,
      body: NEW_WIN,
      status: 409,
    });
    await take('reference_not_found', `POST ${BASE}/wins`, {
      by,
      body: { ...NEW_WIN, horseId: testId(119) },
      status: 400,
    });
    await take('order_mismatch', `PUT ${trainers}/order`, {
      by,
      body: { country: 'uae', ids: [] },
      status: 409,
    });

    const photo = `${trainers}/${CONTENT.bareTrainer}/photo` as const;
    const key = `content/trainers/${CONTENT.bareTrainer}/${testId(851)}.jpg`;
    storage.files.set(key, { bytes: 1000, contentType: 'image/jpeg' });
    await take('alt_required', `PUT ${photo}`, {
      by,
      body: { key },
      status: 409,
    });

    const trainer = { fullName: 'Nora New', country: 'uk' };
    translator.failWith = 'not_configured';
    await take('translation_not_configured', `POST ${trainers}`, {
      by,
      body: trainer,
      status: 503,
    });
    translator.failWith = 'timeout';
    await take('translation_failed', `POST ${trainers}`, {
      by,
      body: trainer,
      status: 503,
    });
    translator.failWith = undefined;
  });

  it('refuses a member with its own code', async () => {
    const { take, db } = server;
    await take('last_system_admin', 'DELETE /me', { by, status: 409 });
    const update = testId(21);
    await db.insert(updates).values({
      id: update,
      trainerId: PEOPLE.trainer,
      postedBy: PEOPLE.trainer,
    });
    const comment = `POST /updates/${update}/comments` as const;
    await take('community_rules_not_agreed', comment, {
      by: 'newcomer',
      body: { body: 'Looks well.' },
      status: 403,
    });
    await take('words_not_allowed', comment, {
      by: 'owner',
      body: { body: 'What bullshit' },
      status: 400,
    });
  });

  it('refuses one file too many in a day', async () => {
    const { take, db } = server;
    await db.insert(dailyUploads).values({
      profileId: PEOPLE.trainer,
      day: sql`(now() at time zone 'Asia/Dubai')::date`,
      files: DAILY_UPLOAD_FILES,
      bytes: 1,
    });
    await take('daily_upload_limit', 'POST /updates/uploads', {
      by: 'trainer',
      body: { contentType: 'image/jpeg', bytes: 1000 },
      status: 429,
    });
  });

  it('refuses one horse too many in a day', async () => {
    const { take, db } = server;
    await db.insert(horses).values(
      Array.from({ length: HORSES_PER_DAY }, (_, i) => ({
        slug: `daily-fill-${i}`,
        name: `Daily Fill ${String.fromCharCode(65 + (i % 26))}${i < 26 ? 'a' : 'b'}`,
        addedBy: PEOPLE.trainer,
      })),
    );
    await take('daily_add_limit', 'POST /horses', {
      by: 'trainer',
      body: { name: 'One Too Many' },
      status: 429,
    });
  });

  it('refuses to bring back a win whose horse is hidden', async () => {
    const { take, db } = server;
    const deletedAt = daysBefore(1);
    await db
      .update(wins)
      .set({ deletedAt })
      .where(eq(wins.id, CONTENT.bareWin));
    await db
      .update(contentHorses)
      .set({ deletedAt })
      .where(eq(contentHorses.id, CONTENT.bareHorse));
    await take('horse_hidden', `POST ${BASE}/wins/${CONTENT.bareWin}/restore`, {
      by,
      body: {},
      status: 409,
    });
  });

  it('refuses one horse too many', async () => {
    const { take, db } = server;
    // Hidden horses count too, and may share a name.
    await db.insert(contentHorses).values(
      Array.from({ length: MAX_CONTENT_HORSES }, (_, n) => ({
        slug: `extra-${n}`,
        name: 'Extra Horse',
        deletedAt: daysBefore(1),
      })),
    );
    await take('limit_reached', `POST ${BASE}/horses`, {
      by,
      body: { name: 'One Too Many', bredIn: null },
      status: 409,
    });
  });

  it('matches the saved samples', () => server.matchSaved('refusals'));
});
