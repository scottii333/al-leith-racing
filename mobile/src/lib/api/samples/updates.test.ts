import { QueryClient } from '@tanstack/react-query';

import { loadLikers, readLikersPage } from '@/lib/api/likers';
import { likeUpdate, unlikeUpdate } from '@/lib/api/likes';
import { removeUpdate } from '@/lib/api/remove-update';
import { loadViewers, recordView } from '@/lib/api/update-views';
import { loadTrainerUpdates, loadUpdate } from '@/lib/api/updates';
import { loadFeedPage } from '@/lib/api/updates-feed';
import { loadUnseenCount, markUpdatesSeen } from '@/lib/api/updates-seen';
import { editUpdate } from '@/lib/edit-update';
import { postUpdate } from '@/lib/post-update';

import samples from '../../../../../backend/samples/updates.json';

import { sampleBook, sampleId, samplePhoto } from './sample-book';
import { NEW_PHOTO } from './sample-changes';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));
jest.mock('@/lib/upload-file', () => ({ sizeOfFile: jest.fn(), uploadFile: jest.fn() }));

const { answerOf, ask, unread } = sampleBook(samples);

const trainer = {
  id: sampleId(2),
  name: 'Thomas Trainer',
  photoUrl: samplePhoto('profiles', 2, 802),
};
const file = (n: number, ending: string) =>
  `https://storage.test/updates/${sampleId(2)}/${sampleId(n)}.${ending}?view`;

const full = {
  id: sampleId(21),
  createdAt: '2026-06-12T08:00:00.000Z',
  editedAt: '2026-06-13T08:00:00.000Z',
  trainer,
  horse: 'Full Star',
  horseId: sampleId(11),
  description: 'Full Star worked well this morning.',
  feeling: 'proud',
  likeCount: 2,
  commentCount: 1,
  likedByMe: true,
  seenByMe: true,
  media: [
    {
      id: sampleId(31),
      kind: 'video',
      url: file(41, 'mp4'),
      posterUrl: file(42, 'jpg'),
      seconds: 34,
    },
    { id: sampleId(32), kind: 'photo', url: file(43, 'jpg') },
  ],
};
const bare = {
  id: sampleId(22),
  createdAt: '2026-06-14T08:00:00.000Z',
  trainer,
  likeCount: 0,
  commentCount: 0,
  likedByMe: false,
  seenByMe: false,
  media: [{ id: sampleId(33), kind: 'photo', url: file(44, 'jpg') }],
};

describe('updates, as our server answers them', () => {
  it('reads the feed, one trainer and one update', async () => {
    await expect(ask('the feed', ({ call }) => loadFeedPage(null, call))).resolves.toMatchObject({
      updates: [bare, full],
      next: null,
    });
    await expect(
      ask("one trainer's updates", ({ call }) => loadTrainerUpdates(trainer.id, call)),
    ).resolves.toEqual([bare, full]);
    await expect(ask('one update', ({ call }) => loadUpdate(full.id, call))).resolves.toEqual(full);
    await expect(
      ask('an update that is gone', ({ call }) => loadUpdate(sampleId(29), call)),
    ).resolves.toBeNull();
  });

  it('reads who liked it and who watched it', async () => {
    const admin = {
      id: sampleId(4),
      name: 'Adam Admin',
      photoUrl: samplePhoto('profiles', 4, 804),
    };
    const owner = {
      id: sampleId(1),
      name: 'Olivia Owner',
      photoUrl: samplePhoto('profiles', 1, 801),
    };
    const likers = [
      { ...admin, role: 'system_admin' },
      { ...owner, role: 'owner' },
    ];
    await expect(
      ask('who liked it', ({ call }) => loadLikers(full.id, null, call)),
    ).resolves.toEqual({ likers, next: null });
    const first = readLikersPage(answerOf('who liked it, a page with more'));
    expect(first?.likers).toEqual(likers.slice(0, 1));
    await expect(
      ask('who liked it, the next page', ({ call }) =>
        loadLikers(full.id, first?.next ?? null, call),
      ),
    ).resolves.toEqual({ likers: likers.slice(1), next: null });
    await expect(ask('who watched it', ({ call }) => loadViewers(full.id, call))).resolves.toEqual([
      { ...admin, at: Date.parse('2026-06-14T08:00:00.000Z') },
      { ...owner, at: Date.parse('2026-06-13T08:00:00.000Z') },
    ]);
  });

  it('reads how many are new', async () => {
    await expect(ask('how many are new', ({ call }) => loadUnseenCount(call))).resolves.toBe(2);
  });
});

describe('updates, as our server takes them', () => {
  const upload = () => Promise.resolve(true);
  const sizeOf = () => undefined;
  const picture = { ...NEW_PHOTO, kind: 'photo' as const };

  it('sends a look at Updates, a Play, a like and a removal', async () => {
    const session = { userId: sampleId(1), role: 'owner' as const };
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    await ask('open Updates', ({ call }) =>
      markUpdatesSeen({ call, client, session, newest: full.id }),
    );
    await expect(ask('press Play', ({ call }) => recordView(bare.id, call))).resolves.toBe(true);
    await ask('like', ({ call }) => likeUpdate(bare.id, call));
    await ask('unlike', ({ call }) => unlikeUpdate(bare.id, call));
  });

  it('posts an update with a video', async () => {
    const video = {
      ...NEW_PHOTO,
      uri: 'file:///new.mp4',
      kind: 'video' as const,
      bytes: 5_000_000,
      seconds: 12,
    };
    const draft = {
      media: [video],
      horseId: sampleId(11),
      feeling: 'happy' as const,
      description: 'First gallop on the new track.',
      clientId: sampleId(51),
    };
    await expect(
      ask(['ask where to send a video', 'post an update'], ({ call }) =>
        postUpdate(draft, { call, upload, sizeOf }),
      ),
    ).resolves.toEqual({ posted: sampleId(903) });
  });

  it('edits an update: a kept photo, a new one, and every other box cleared', async () => {
    const kept = { id: sampleId(32), kind: 'photo' as const, uri: file(43, 'jpg') };
    await expect(
      ask(['ask where to send a photo', 'edit an update'], ({ call }) =>
        editUpdate(full.id, { media: [kept, picture] }, { call, upload, sizeOf }),
      ),
    ).resolves.toBe('saved');
  });

  it('removes an update', async () => {
    await expect(ask('remove an update', ({ call }) => removeUpdate(bare.id, call))).resolves.toBe(
      'removed',
    );
  });
});

it('reads every sample', () => expect(unread()).toEqual([]));
