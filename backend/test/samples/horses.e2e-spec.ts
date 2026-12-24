import { takePhoto } from './sample-photo.js';
import { startSampleServer, type SampleServer } from './sample-server.js';
import { HORSES } from './sample-stable.js';

describe.skipIf(process.env.TEST_AS_APP_ROLE)('samples: horses', () => {
  let server: SampleServer;

  beforeAll(async () => {
    server = await startSampleServer();
  });
  afterAll(() => server.stop());

  it('answers what the app reads', async () => {
    await server.take('the horses', 'GET /horses', { by: 'owner' });
  });

  it('takes what the app sends', async () => {
    const { take } = server;
    const by = 'trainer';
    await take('add a horse', 'POST /horses', {
      by,
      body: {
        name: 'New Dawn',
        bredIn: 'AE',
        sex: 'colt',
        foaledYear: 2023,
        breed: 'Arabian',
        colour: 'Grey',
        sire: 'Old Dawn',
        dam: 'Early Light',
      },
      status: 201,
    });
    await take('add a horse with only a name', 'POST /horses', {
      by,
      body: { name: 'Quiet Hour' },
      status: 201,
    });
    await take('add a horse whose name is taken', 'POST /horses', {
      by,
      body: { name: 'Full Star' },
      status: 409,
    });
    await take('edit a horse', `PATCH /horses/${HORSES.full}`, {
      by,
      body: { name: 'Fuller Star', sex: 'mare' },
    });

    await takePhoto(server, by, 'the photo', `/horses/${HORSES.bare}/photo`);
    await take('remove a horse', `DELETE /horses/${HORSES.full}`, {
      by,
      status: 204,
    });
  });

  it('matches the saved samples', () => server.matchSaved('horses'));
});
