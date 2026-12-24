import { COMMUNITY_RULES_VERSION } from '../../src/profiles/community-rules.js';
import { takePhoto } from './sample-photo.js';
import { startSampleServer, type SampleServer } from './sample-server.js';

describe.skipIf(process.env.TEST_AS_APP_ROLE)('samples: me', () => {
  let server: SampleServer;

  beforeAll(async () => {
    server = await startSampleServer();
  });
  afterAll(() => server.stop());

  it('answers what the app reads', async () => {
    const { take } = server;
    await take('me, an owner', 'GET /me', { by: 'owner' });
    await take('me, a trainer', 'GET /me', { by: 'trainer' });
    await take('me, the system admin', 'GET /me', { by: 'admin' });
    await take('me, before agreeing to the rules', 'GET /me', {
      by: 'newcomer',
    });
  });

  it('takes what the app sends', async () => {
    const { take } = server;
    await take('agree to the rules', 'POST /me/community-rules', {
      by: 'newcomer',
      body: { version: COMMUNITY_RULES_VERSION },
    });
    await takePhoto(server, 'trainer', 'my photo', '/me/photo');
    await take('delete my account', 'DELETE /me', { by: 'owner', status: 204 });
  });

  it('matches the saved samples', () => server.matchSaved('me'));
});
