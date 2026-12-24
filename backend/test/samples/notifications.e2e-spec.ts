import {
  notifications,
  raceDays,
  raceEntries,
  reports,
  updates,
} from '../../src/database/schema/index.js';
import { CONTENT, seedSampleContent } from './sample-content.js';
import { startSampleServer, type SampleServer } from './sample-server.js';
import { HORSES, PEOPLE } from './sample-stable.js';
import { daysBefore, testId } from './steady.js';

const ABOUT = testId(21);
const ABOUT_NO_HORSE = testId(22);
const RACE = testId(61);
const RACE_DAY = testId(81);
const REPORT = testId(91);

describe.skipIf(process.env.TEST_AS_APP_ROLE)('samples: notifications', () => {
  let server: SampleServer;

  beforeAll(async () => {
    server = await startSampleServer();
    const { db } = server;
    await seedSampleContent(db);
    const by = { trainerId: PEOPLE.trainer };
    await db.insert(updates).values([
      {
        ...by,
        id: ABOUT,
        postedBy: PEOPLE.trainer,
        horseId: HORSES.full,
      },
      { ...by, id: ABOUT_NO_HORSE, postedBy: PEOPLE.trainer },
    ]);
    await db.insert(raceEntries).values({
      ...by,
      id: RACE,
      addedBy: PEOPLE.trainer,
      horseId: HORSES.full,
      raceName: 'The Sample Cup',
      racecourse: 'Meydan',
      raceDate: '2026-06-20',
    });
    await db
      .insert(raceDays)
      .values({ id: RACE_DAY, raceDate: '2026-06-19', venue: 'jebelali' });
    await db.insert(reports).values({
      id: REPORT,
      reporterId: PEOPLE.owner,
      kind: 'update',
      updateId: ABOUT,
      reason: 'spam',
    });
    const { trainer, otherTrainer, owner } = PEOPLE;
    // One line of every kind there is, so a new kind has to be added here too.
    const lines = [
      { kind: 'newPost', actorId: trainer, updateId: ABOUT },
      { kind: 'postLiked', actorId: owner, updateId: ABOUT_NO_HORSE },
      { kind: 'newComment', actorId: owner, updateId: ABOUT },
      { kind: 'newReply', actorId: otherTrainer, updateId: ABOUT },
      { kind: 'horseAdded', actorId: trainer, horseId: HORSES.full },
      { kind: 'newWin', winId: CONTENT.fullWin },
      { kind: 'raceDay', raceDayId: RACE_DAY },
      { kind: 'raceAdded', actorId: trainer, raceEntryId: RACE },
      { kind: 'newReport', actorId: owner, reportId: REPORT },
    ];
    await db.insert(notifications).values(
      lines.map((line, n) => ({
        ...line,
        id: testId(201 + n),
        profileId: PEOPLE.admin,
        createdAt: daysBefore(20 - n),
        readAt: n < 2 ? daysBefore(1) : null,
      })),
    );
  });
  afterAll(() => server.stop());

  it('answers what the app reads', async () => {
    const { take } = server;
    const by = 'admin';
    await take('the notifications', 'GET /notifications?limit=50', { by });
    await take('how many are unread', 'GET /notifications/unread-count', {
      by,
    });
  });

  it('takes what the app sends', async () => {
    await server.take('read all', 'POST /notifications/read-all', {
      by: 'admin',
      body: {},
      status: 204,
    });
  });

  it('matches the saved samples', () => server.matchSaved('notifications'));
});
