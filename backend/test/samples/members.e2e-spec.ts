import { startSampleServer, type SampleServer } from './sample-server.js';
import { PEOPLE } from './sample-stable.js';
import { testId } from './steady.js';

describe.skipIf(process.env.TEST_AS_APP_ROLE)('samples: members', () => {
  let server: SampleServer;

  beforeAll(async () => {
    server = await startSampleServer();
  });
  afterAll(() => server.stop());

  it('answers what the app reads', async () => {
    const { take } = server;
    const by = 'admin';
    await take('the members', 'GET /members', { by });
    await take('one member', `GET /members/${PEOPLE.owner}`, { by });
    await take('a member that is gone', `GET /members/${testId(9)}`, {
      by,
      status: 404,
    });
    await take('trainer accounts', 'GET /trainer-accounts', { by: 'owner' });
  });

  it('takes what the app sends', async () => {
    const { take } = server;
    const by = 'admin';
    const invited = {
      role: 'trainer',
      fullName: 'Ingrid Invited',
      email: 'ingrid@example.test',
    };
    await take('invite a member', 'POST /members', {
      by,
      body: invited,
      status: 201,
    });
    await take('invite a review account', 'POST /members', {
      by,
      body: {
        role: 'owner',
        fullName: 'Rita Reviewer',
        email: 'rita@example.test',
        isReview: true,
      },
      status: 201,
    });
    await take('invite the same member again', 'POST /members', {
      by,
      body: invited,
      status: 409,
    });
    await take(
      'send the invite again',
      `POST /members/${PEOPLE.newcomer}/invite`,
      { by, body: {}, status: 204 },
    );
    await take(
      'send it to a member who signed in',
      `POST /members/${PEOPLE.owner}/invite`,
      { by, body: {}, status: 409 },
    );
    await take('correct a name', `PATCH /members/${PEOPLE.newcomer}/name`, {
      by,
      body: { fullName: 'Nadia Newman' },
    });
    await take('remove access', `DELETE /members/${PEOPLE.newcomer}`, {
      by,
      status: 204,
    });
    const remove = `DELETE /members/${PEOPLE.newcomer}/account` as const;
    await take('delete an account', remove, { by, status: 204 });
    await take('delete it again', remove, { by, status: 404 });
    await take('the deleted account', `GET /members/${PEOPLE.newcomer}`, {
      by,
      status: 404,
    });
  });

  it('matches the saved samples', () => server.matchSaved('members'));
});
