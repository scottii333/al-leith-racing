import { updateComments, updates } from '../../src/database/schema/index.js';
import { startSampleServer, type SampleServer } from './sample-server.js';
import { PEOPLE } from './sample-stable.js';
import { daysBefore, testId } from './steady.js';

const UPDATE = testId(21);
const FULL = testId(31);
const BARE = testId(32);

describe.skipIf(process.env.TEST_AS_APP_ROLE)('samples: comments', () => {
  let server: SampleServer;

  beforeAll(async () => {
    server = await startSampleServer();
    const { db } = server;
    await db.insert(updates).values({
      id: UPDATE,
      trainerId: PEOPLE.trainer,
      postedBy: PEOPLE.trainer,
      createdAt: daysBefore(9),
    });
    const row = { updateId: UPDATE };
    await db.insert(updateComments).values([
      {
        ...row,
        id: FULL,
        profileId: PEOPLE.owner,
        body: 'She looks ready.',
        createdAt: daysBefore(8),
        editedAt: daysBefore(7),
      },
      {
        ...row,
        id: BARE,
        profileId: PEOPLE.otherTrainer,
        body: 'Well done.',
        createdAt: daysBefore(6),
      },
    ]);
    await db.insert(updateComments).values([
      {
        ...row,
        id: testId(41),
        parentId: FULL,
        profileId: PEOPLE.trainer,
        body: 'She is.',
        createdAt: daysBefore(5),
      },
      {
        ...row,
        id: testId(42),
        parentId: FULL,
        profileId: PEOPLE.admin,
        body: 'Good news.',
        createdAt: daysBefore(4),
      },
    ]);
  });
  afterAll(() => server.stop());

  const comments = `/updates/${UPDATE}/comments` as const;
  const replies = `${comments}/${FULL}/replies` as const;

  it('answers what the app reads', async () => {
    const { take } = server;
    const by = 'owner';
    await take('the comments', `GET ${comments}?limit=30`, { by });
    const first = await take(
      'the comments, a page with more',
      `GET ${comments}?limit=1`,
      { by },
    );
    await take(
      'the comments, the next page',
      `GET ${comments}?limit=30&after=${first.next}`,
      { by },
    );
    await take('the replies', `GET ${replies}?limit=20`, { by });
    await take(
      'the comments of an update that is gone',
      `GET /updates/${testId(29)}/comments?limit=30`,
      { by, status: 404 },
    );
  });

  it('takes what the app sends', async () => {
    const { take } = server;
    const by = 'owner';
    await take('send a comment', `POST ${comments}`, {
      by,
      body: { body: 'See you at Meydan.', clientId: testId(51) },
      status: 201,
    });
    await take('send a reply', `POST ${comments}`, {
      by,
      body: {
        body: 'Thank you.',
        parentId: FULL,
        clientId: testId(52),
      },
      status: 201,
    });
    await take('change a comment', `PATCH ${comments}/${FULL}`, {
      by,
      body: { body: 'She looks ready to run.' },
    });
    await take('remove a comment', `DELETE ${comments}/${FULL}`, {
      by,
      status: 204,
    });
  });

  it('matches the saved samples', () => server.matchSaved('comments'));
});
