import { seedSampleContent } from './sample-content.js';
import { startSampleServer, type SampleServer } from './sample-server.js';

describe.skipIf(process.env.TEST_AS_APP_ROLE)('samples: content', () => {
  let server: SampleServer;

  beforeAll(async () => {
    server = await startSampleServer();
    await seedSampleContent(server.db);
  });
  afterAll(() => server.stop());

  it('answers what the app reads, with no account', async () => {
    await server.take('the public content', 'GET /content');
  });

  it('matches the saved samples', () => server.matchSaved('content'));
});
