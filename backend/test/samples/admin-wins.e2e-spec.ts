import { CONTENT, seedSampleContent } from './sample-content.js';
import { takePhoto } from './sample-photo.js';
import { startSampleServer, type SampleServer } from './sample-server.js';

const by = 'admin';

// The app always sends every box, an empty one as null.
const FULL_WIN = {
  horseId: CONTENT.fullHorse,
  trainerIds: [CONTENT.fullTrainer],
  raceDate: '2026-03-01',
  country: 'france',
  grade: 'G1',
  surface: 'all_weather',
  winningTime: '1:12.90',
  odds: '11/4',
  fieldSize: 9,
  prizeAed: 80_000,
  raceNameEn: 'The Sample Trophy',
  racecourseEn: 'Chantilly',
  categoryEn: 'Group 1',
  distanceEn: '1,200m',
  goingEn: 'Standard',
  jockeyEn: 'Jo Jockey',
  marginEn: 'a head',
  otherTrainerEn: null,
  reportEn: 'A brave finish.',
  photoAltEn: 'Public Star wins again',
  newsPhotoAltEn: 'The trophy',
  photoFocusX: 55,
};
const EMPTY_WIN = {
  grade: null,
  surface: null,
  winningTime: null,
  odds: null,
  fieldSize: null,
  prizeAed: null,
  distanceEn: null,
  goingEn: null,
  jockeyEn: null,
  marginEn: null,
  photoAltEn: null,
  newsPhotoAltEn: null,
  photoFocusX: null,
};

describe.skipIf(process.env.TEST_AS_APP_ROLE)('samples: admin wins', () => {
  let server: SampleServer;

  beforeAll(async () => {
    server = await startSampleServer();
    await seedSampleContent(server.db);
  });
  afterAll(() => server.stop());

  it('takes the wins the app sends', async () => {
    const { take } = server;
    const base = '/admin/content/wins';
    const one = `${base}/${CONTENT.bareWin}` as const;
    await take('add a win', `POST ${base}`, {
      by,
      body: FULL_WIN,
      status: 201,
    });
    await take('edit a win', `PATCH ${one}`, {
      by,
      body: {
        ...FULL_WIN,
        ...EMPTY_WIN,
        horseId: CONTENT.bareHorse,
        trainerIds: [],
        otherTrainerEn: 'Oscar Other',
        country: 'morocco',
        reportEn: 'A first win.',
        // A photo is only kept with its description, so the photos below need these two.
        photoAltEn: 'Plain Moon at the post',
        newsPhotoAltEn: 'Plain Moon at home',
        expectedVersion: 1,
      },
    });
    await takePhoto(server, by, "a win's photo", `${one}/photo`);
    await takePhoto(server, by, "a win's second photo", `${one}/news-photo`);
    await take('hide a win', `DELETE ${one}`, { by, status: 204 });
    await take('bring a win back', `POST ${one}/restore`, {
      by,
      body: {},
      status: 204,
    });
  });

  it('matches the saved samples', () => server.matchSaved('admin-wins'));
});
