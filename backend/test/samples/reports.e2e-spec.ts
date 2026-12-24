import {
  reports,
  updateComments,
  updates,
} from '../../src/database/schema/index.js';
import { startSampleServer, type SampleServer } from './sample-server.js';
import { HORSES, PEOPLE } from './sample-stable.js';
import { daysBefore, testId } from './steady.js';

const UPDATE = testId(21);
const UPDATE_NO_HORSE = testId(22);
const COMMENT = testId(31);

describe.skipIf(process.env.TEST_AS_APP_ROLE)('samples: reports', () => {
  let server: SampleServer;

  beforeAll(async () => {
    server = await startSampleServer();
    const { db } = server;
    const by = { trainerId: PEOPLE.trainer, postedBy: PEOPLE.trainer };
    await db.insert(updates).values([
      { ...by, id: UPDATE, horseId: HORSES.full },
      { ...by, id: UPDATE_NO_HORSE },
    ]);
    await db.insert(updateComments).values({
      id: COMMENT,
      updateId: UPDATE,
      profileId: PEOPLE.otherTrainer,
      body: 'A comment to report.',
    });
    const row = (n: number) => ({
      id: testId(n),
      createdAt: daysBefore(30 - n),
    });
    await db.insert(reports).values([
      {
        ...row(1),
        reporterId: PEOPLE.owner,
        kind: 'member',
        profileId: PEOPLE.otherTrainer,
        reason: 'abuse',
      },
      {
        ...row(2),
        reporterId: PEOPLE.otherTrainer,
        kind: 'update',
        updateId: UPDATE_NO_HORSE,
        reason: 'false',
      },
      {
        ...row(3),
        reporterId: PEOPLE.otherTrainer,
        kind: 'comment',
        commentId: COMMENT,
        reason: 'spam',
        state: 'closed',
        action: 'no_action',
        closedBy: PEOPLE.admin,
        closedAt: daysBefore(1),
      },
    ]);
  });
  afterAll(() => server.stop());

  it('takes what the app sends', async () => {
    const { take } = server;
    const by = 'owner';
    const update = { kind: 'update', id: UPDATE, reason: 'spam' };
    await take('report an update', 'POST /reports', {
      by,
      body: update,
      status: 201,
    });
    await take('report the same update again', 'POST /reports', {
      by,
      body: update,
      status: 409,
    });
    await take('report a comment', 'POST /reports', {
      by,
      body: {
        kind: 'comment',
        id: COMMENT,
        reason: 'other',
        details: 'This is not about racing.',
      },
      status: 201,
    });
    await take('report a member', 'POST /reports', {
      by: 'trainer',
      body: { kind: 'member', id: PEOPLE.owner, reason: 'abuse' },
      status: 201,
    });
  });

  it('answers what the app reads', async () => {
    const { take } = server;
    const by = 'admin';
    await take('the reports', 'GET /reports?limit=20', { by });
    const first = await take(
      'the reports, a page with more',
      'GET /reports?limit=1',
      { by },
    );
    await take(
      'the reports, the next page',
      `GET /reports?limit=20&after=${first.next}`,
      { by },
    );
    await take('how many are open', 'GET /reports/open-count', { by });
  });

  it('takes what the admin decides', async () => {
    const { take } = server;
    const by = 'admin';
    const close = `POST /reports/${testId(1)}/close` as const;
    const body = { action: 'no_action' };
    await take('close a report', close, { by, body });
    await take('close it again', close, { by, body, status: 409 });
    await take(
      'close a report that is gone',
      `POST /reports/${testId(9)}/close`,
      {
        by,
        body: { action: 'remove_content' },
        status: 404,
      },
    );
  });

  it('matches the saved samples', () => server.matchSaved('reports'));
});
