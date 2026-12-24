import {
  updateComments,
  updateLikes,
  updateMedia,
  updates,
  updateViews,
} from '../../src/database/schema/index.js';
import { startSampleServer, type SampleServer } from './sample-server.js';
import { HORSES, PEOPLE } from './sample-stable.js';
import { daysBefore, testId } from './steady.js';

const FULL = testId(21);
const BARE = testId(22);
const VIDEO = testId(31);
const PHOTO = testId(32);

const file = (n: number, ending: string) =>
  `updates/${PEOPLE.trainer}/${testId(n)}.${ending}`;

describe.skipIf(process.env.TEST_AS_APP_ROLE)('samples: updates', () => {
  let server: SampleServer;

  beforeAll(async () => {
    server = await startSampleServer();
    const { db } = server;
    const by = { trainerId: PEOPLE.trainer, postedBy: PEOPLE.trainer };
    await db.insert(updates).values([
      {
        ...by,
        id: FULL,
        horseId: HORSES.full,
        description: 'Full Star worked well this morning.',
        feeling: 'proud',
        createdAt: daysBefore(3),
        editedAt: daysBefore(2),
      },
      { ...by, id: BARE, createdAt: daysBefore(1) },
    ]);
    await db.insert(updateMedia).values([
      {
        id: VIDEO,
        updateId: FULL,
        position: 1,
        kind: 'video',
        mediaKey: file(41, 'mp4'),
        posterKey: file(42, 'jpg'),
        seconds: 34,
        status: 'ready',
      },
      {
        id: PHOTO,
        updateId: FULL,
        position: 2,
        kind: 'photo',
        mediaKey: file(43, 'jpg'),
        status: 'ready',
      },
      {
        id: testId(33),
        updateId: BARE,
        position: 1,
        kind: 'photo',
        mediaKey: file(44, 'jpg'),
        status: 'ready',
      },
    ]);
    await db.insert(updateLikes).values([
      { updateId: FULL, profileId: PEOPLE.owner, createdAt: daysBefore(2) },
      { updateId: FULL, profileId: PEOPLE.admin, createdAt: daysBefore(1) },
    ]);
    await db.insert(updateViews).values([
      { updateId: FULL, profileId: PEOPLE.owner, lastSeenAt: daysBefore(2) },
      { updateId: FULL, profileId: PEOPLE.admin, lastSeenAt: daysBefore(1) },
    ]);
    await db.insert(updateComments).values({
      updateId: FULL,
      profileId: PEOPLE.owner,
      body: 'Good to see.',
    });
  });
  afterAll(() => server.stop());

  it('answers what the app reads', async () => {
    const { take } = server;
    const by = 'owner';
    await take('the feed', 'GET /updates?limit=50', { by });
    await take(
      "one trainer's updates",
      `GET /updates?trainerId=${PEOPLE.trainer}&limit=50`,
      { by },
    );
    await take('one update', `GET /updates/${FULL}`, { by });
    await take('an update that is gone', `GET /updates/${testId(29)}`, {
      by,
      status: 404,
    });
    await take('how many are new', 'GET /updates/unseen-count', { by });
    await take('who liked it', `GET /updates/${FULL}/likes?limit=30`, { by });
    const first = await take(
      'who liked it, a page with more',
      `GET /updates/${FULL}/likes?limit=1`,
      { by },
    );
    await take(
      'who liked it, the next page',
      `GET /updates/${FULL}/likes?limit=30&after=${encodeURIComponent(first.next)}`,
      { by },
    );
    await take('who watched it', `GET /updates/${FULL}/views`, {
      by: 'trainer',
    });
  });

  it('takes what the app sends', async () => {
    const { take, storage } = server;
    const by = 'owner';
    const none = { by, body: {}, status: 204 };
    await take('open Updates', 'POST /updates/seen', none);
    await take('press Play', `POST /updates/${BARE}/views`, none);
    await take('like', `PUT /updates/${BARE}/like`, { by, status: 204 });
    await take('unlike', `DELETE /updates/${BARE}/like`, { by, status: 204 });

    const trainer = { by: 'trainer', status: 201 };
    const video = await take(
      'ask where to send a video',
      'POST /updates/uploads',
      {
        ...trainer,
        body: { contentType: 'video/mp4', bytes: 5_000_000 },
      },
    );
    storage.files.set(video.key, {
      bytes: 5_000_000,
      contentType: 'video/mp4',
    });
    const photo = await take(
      'ask where to send a photo',
      'POST /updates/uploads',
      {
        ...trainer,
        body: { contentType: 'image/jpeg', bytes: 1000 },
      },
    );
    storage.files.set(photo.key, { bytes: 1000, contentType: 'image/jpeg' });
    await take('post an update', 'POST /updates', {
      ...trainer,
      body: {
        clientId: testId(51),
        horseId: HORSES.full,
        feeling: 'happy',
        description: 'First gallop on the new track.',
        media: [{ key: video.key, seconds: 12 }],
      },
    });
    await take('edit an update', `PATCH /updates/${FULL}`, {
      by: 'trainer',
      body: {
        horseId: null,
        feeling: null,
        description: null,
        media: [{ id: PHOTO }, { key: photo.key }],
      },
    });
    await take('remove an update', `DELETE /updates/${BARE}`, {
      by: 'trainer',
      status: 204,
    });
  });

  it('matches the saved samples', () => server.matchSaved('updates'));
});
