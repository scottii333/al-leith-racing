import { raceEntries } from '../../src/database/schema/index.js';
import { startSampleServer, type SampleServer } from './sample-server.js';
import { HORSES, PEOPLE } from './sample-stable.js';
import { testId } from './steady.js';

const FULL = testId(61);
const BARE = testId(62);

const NEW_RACE = {
  horseId: HORSES.full,
  raceName: 'The Sample Stakes',
  racecourse: 'Jebel Ali',
  raceDate: '2026-07-10',
  startTime: '19:30',
  metres: 1600,
  raceClass: 'Listed',
};

describe.skipIf(process.env.TEST_AS_APP_ROLE)('samples: races', () => {
  let server: SampleServer;

  beforeAll(async () => {
    server = await startSampleServer();
    const by = { trainerId: PEOPLE.trainer, addedBy: PEOPLE.trainer };
    await server.db.insert(raceEntries).values([
      {
        ...by,
        id: FULL,
        horseId: HORSES.full,
        raceName: 'The Sample Cup',
        racecourse: 'Meydan',
        raceDate: '2026-06-20',
        startTime: '18:05',
        metres: 1400,
        raceClass: 'Group 3',
      },
      {
        ...by,
        id: BARE,
        horseId: HORSES.bare,
        raceName: 'The Plain Race',
        racecourse: 'Al Ain',
        raceDate: '2026-06-21',
      },
    ]);
  });
  afterAll(() => server.stop());

  it('answers what the app reads', async () => {
    const { take } = server;
    const by = 'owner';
    const first = await take(
      'the races, a page with more',
      'GET /race-entries?limit=1',
      { by },
    );
    await take('the races', 'GET /race-entries?limit=50', { by });
    await take(
      'the races, the next page',
      `GET /race-entries?limit=50&after=${first.next}`,
      { by },
    );
    await take('one race', `GET /race-entries/${FULL}`, { by });
    await take('a race that is gone', `GET /race-entries/${testId(69)}`, {
      by,
      status: 404,
    });
  });

  it('takes what the app sends', async () => {
    const { take } = server;
    const by = 'trainer';
    await take('add a race', 'POST /race-entries', {
      by,
      body: NEW_RACE,
      status: 201,
    });
    await take('add a race with only what is required', 'POST /race-entries', {
      by,
      body: {
        horseId: HORSES.bare,
        raceName: 'The Other Race',
        racecourse: 'Abu Dhabi',
        raceDate: '2026-07-11',
      },
      status: 201,
    });
    await take('add the same race again', 'POST /race-entries', {
      by,
      body: NEW_RACE,
      status: 409,
    });
    await take('add a race for an unknown horse', 'POST /race-entries', {
      by,
      body: { ...NEW_RACE, horseId: testId(19) },
      status: 404,
    });
    await take('edit a race', `PATCH /race-entries/${FULL}`, {
      by,
      body: { ...NEW_RACE, raceName: 'The Sample Trophy' },
    });
    await take('remove a race', `DELETE /race-entries/${BARE}`, {
      by,
      status: 204,
    });
  });

  it('matches the saved samples', () => server.matchSaved('races'));
});
