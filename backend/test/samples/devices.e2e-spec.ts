import { startSampleServer, type SampleServer } from './sample-server.js';

const PHONE = {
  platform: 'ios',
  pushToken: 'a1'.repeat(32),
  language: 'ar',
  installKey: 'b2'.repeat(32),
};
const FORGET = { pushToken: PHONE.pushToken, installKey: PHONE.installKey };

describe.skipIf(process.env.TEST_AS_APP_ROLE)('samples: phones', () => {
  let server: SampleServer;

  beforeAll(async () => {
    server = await startSampleServer();
  });
  afterAll(() => server.stop());

  it('takes what the app sends', async () => {
    const { take } = server;
    const status = 204;
    await take('a phone with no account', 'POST /devices', {
      body: PHONE,
      status,
    });
    await take("a member's phone", 'POST /devices', {
      by: 'owner',
      body: PHONE,
      status,
    });
    await take("forget a member's phone", 'POST /devices/unregister', {
      by: 'owner',
      body: FORGET,
      status,
    });
    await take('forget a phone with no account', 'POST /devices/unregister', {
      body: FORGET,
      status,
    });
  });

  it('matches the saved samples', () => server.matchSaved('devices'));
});
