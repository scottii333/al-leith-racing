import { CONTENT, seedSampleContent } from './sample-content.js';
import { takePhoto } from './sample-photo.js';
import { startSampleServer, type SampleServer } from './sample-server.js';

const BASE = '/admin/content';
const by = 'admin';

describe.skipIf(process.env.TEST_AS_APP_ROLE)('samples: admin content', () => {
  let server: SampleServer;

  beforeAll(async () => {
    server = await startSampleServer();
    await seedSampleContent(server.db);
  });
  afterAll(() => server.stop());

  it('answers what the app reads', async () => {
    const { take } = server;
    await take('the trainers', `GET ${BASE}/trainers`, { by });
    await take('the horses', `GET ${BASE}/horses`, { by });
    await take('the wins', `GET ${BASE}/wins`, { by });
    await take('the stable numbers', `GET ${BASE}/stable-facts`, { by });
  });

  it('takes the horses the app sends', async () => {
    const { take } = server;
    const spare = `${BASE}/horses/${CONTENT.spareHorse}` as const;
    await take('add a horse', `POST ${BASE}/horses`, {
      by,
      body: { name: 'New Dawn', bredIn: 'AE' },
      status: 201,
    });
    await take('edit a horse', `PATCH ${spare}`, {
      by,
      body: { name: 'Spare Sunrise', bredIn: null, expectedVersion: 1 },
    });
    await take('hide a horse', `DELETE ${spare}`, { by, status: 204 });
    await take('bring a horse back', `POST ${spare}/restore`, {
      by,
      body: {},
      status: 204,
    });
  });

  it('takes the trainers the app sends', async () => {
    const { take } = server;
    const base = `${BASE}/trainers` as const;
    const one = `${base}/${CONTENT.bareTrainer}` as const;
    const added = await take('add a trainer', `POST ${base}`, {
      by,
      body: {
        fullName: 'Nora New',
        country: 'uk',
        knownFor: null,
        bioEn: null,
        photoAltEn: null,
      },
      status: 201,
    });
    const edited = await take('edit a trainer', `PATCH ${one}`, {
      by,
      body: {
        fullName: 'Peter Plainer',
        country: 'uk',
        knownFor: 'Plain Moon',
        bioEn: 'Trains Plain Moon.',
        photoAltEn: 'Peter Plainer at the yard',
        expectedVersion: 1,
      },
    });
    await take("set a trainer's horses", `PUT ${one}/horses`, {
      by,
      body: {
        horseIds: [CONTENT.spareHorse, CONTENT.bareHorse],
        expectedVersion: edited.version,
      },
    });
    await take('change the order', `PUT ${base}/order`, {
      by,
      body: { country: 'uk', ids: [added.id, CONTENT.bareTrainer] },
      status: 204,
    });
    await takePhoto(server, by, "a trainer's photo", `${one}/photo`);
    await take('hide a trainer', `DELETE ${one}`, { by, status: 204 });
    await take('bring a trainer back', `POST ${one}/restore`, {
      by,
      body: {},
      status: 204,
    });
  });

  it('takes the stable numbers the app sends', async () => {
    await server.take('save the stable numbers', `PUT ${BASE}/stable-facts`, {
      by,
      body: {
        horsesTotal: 102,
        stables: 12,
        countries: 4,
        winsTotal: 203,
        uae: { wins: 22, runs: 123, placings: 44, prizeAed: 5_100_000 },
        europe: { franceWins: 15, ukWins: 26, placings: 37 },
        asOf: '2026-06-14',
        expectedVersion: 1,
      },
    });
  });

  it('matches the saved samples', () => server.matchSaved('admin-content'));
});
