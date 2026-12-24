import { horseWins } from '../../src/database/schema/index.js';
import { startSampleServer, type SampleServer } from './sample-server.js';
import { HORSES, PEOPLE } from './sample-stable.js';
import { testId } from './steady.js';

const FULL = testId(71);
const BARE = testId(72);

describe.skipIf(process.env.TEST_AS_APP_ROLE)('samples: horse wins', () => {
  let server: SampleServer;

  beforeAll(async () => {
    server = await startSampleServer();
    const by = { horseId: HORSES.full, addedBy: PEOPLE.trainer };
    await server.db.insert(horseWins).values([
      {
        ...by,
        id: FULL,
        raceName: 'The Sample Cup',
        racecourse: 'Meydan',
        country: 'AE',
        raceDate: '2026-02-14',
        level: 'G2',
        jockey: 'Jo Jockey',
        metres: 1600,
        winningTime: '1:36.20',
        margin: '2 lengths',
        odds: '5/1',
        fieldSize: 12,
        surface: 'turf',
        prize: 'AED 500,000',
        report: 'She led all the way.',
      },
      {
        ...by,
        id: BARE,
        raceName: 'The Plain Race',
        racecourse: 'Ascot',
        country: 'GB',
        raceDate: '2025-07-01',
      },
    ]);
  });
  afterAll(() => server.stop());

  it('answers what the app reads', async () => {
    const { take } = server;
    const by = 'owner';
    await take('the record', 'GET /horses/full-star/wins?limit=20', { by });
    const first = await take(
      'the record, a page with more',
      'GET /horses/full-star/wins?limit=1',
      { by },
    );
    await take(
      'the record, the next page',
      `GET /horses/full-star/wins?limit=20&after=${first.next}`,
      { by },
    );
  });

  it('takes what the app sends', async () => {
    const { take } = server;
    const by = 'trainer';
    const add = `POST /horses/${HORSES.full}/wins` as const;
    const least = {
      raceName: 'The Small Race',
      racecourse: 'Deauville',
      country: 'FR',
      raceDate: '2025-08-02',
    };
    await take('add a win', add, {
      by,
      body: {
        raceName: 'The Sample Trophy',
        racecourse: 'Jebel Ali',
        country: 'AE',
        raceDate: '2026-03-01',
        level: 'handicap',
        jockey: 'Jo Jockey',
        metres: 1200,
        winningTime: '1:12.90',
        margin: 'a head',
        odds: '11/4',
        fieldSize: 9,
        surface: 'dirt',
        prize: 'AED 80,000',
        report: 'A brave finish.',
      },
      status: 201,
    });
    await take('add a win with only what is required', add, {
      by,
      body: least,
      status: 201,
    });
    await take('add the same win again', add, { by, body: least, status: 409 });
    await take('edit a win', `PATCH /horse-wins/${BARE}`, {
      by,
      body: { ...least, raceName: 'The Plain Stakes', surface: 'all_weather' },
    });
    await take('remove a win', `DELETE /horse-wins/${FULL}`, {
      by,
      status: 204,
    });
  });

  it('matches the saved samples', () => server.matchSaved('horse-wins'));
});
