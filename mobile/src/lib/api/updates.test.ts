import { ApiFailure, type ApiAnswer, type ApiProblem, type ApiRequest } from '@/lib/api/client';
import {
  feedQuery,
  loadFeed,
  loadTrainerUpdates,
  loadUpdate,
  readUpdate,
  readUpdatePage,
  trainerUpdatesQuery,
  updateIdOf,
} from '@/lib/api/updates';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const ID = '01900000-0000-7000-8000-0000000000a1';
const TRAINER = '01900000-0000-7000-8000-00000000000c';
const CLIP = 'https://assets.mixkit.co/clip.mp4';
const STILL = 'https://assets.mixkit.co/clip.jpg';
const row = {
  id: ID,
  createdAt: '2026-12-16T09:30:00.000Z',
  trainer: { id: TRAINER, fullName: 'Karl Burke' },
  horse: { id: 'h-1', slug: 'miss-yechance', name: 'Miss Yechance' },
  likeCount: 2,
  commentCount: 1,
  likedByMe: true,
  videos: [{ id: 'v-1', position: 0, seconds: 20, url: CLIP, posterUrl: STILL }],
};

const yes = (data: unknown): ApiAnswer => ({ ok: true, data });
const no = (problem: ApiProblem): ApiAnswer => ({ ok: false, problem });
const server = (answer: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(answer));

describe('readUpdate', () => {
  it('reads an update with its trainer account, horse and videos', () => {
    expect(readUpdate(row)).toEqual({
      id: ID,
      createdAt: row.createdAt,
      trainer: { id: TRAINER, name: 'Karl Burke' },
      horse: 'Miss Yechance',
      likeCount: 2,
      commentCount: 1,
      likedByMe: true,
      videos: [{ url: CLIP, posterUrl: STILL, seconds: 20 }],
    });
  });

  it.each([
    ['no id', { ...row, id: undefined }],
    ['an id that is not one', { ...row, id: 'burke-miss-yechance' }],
    ['no date', { ...row, createdAt: 'yesterday' }],
    ['a trainer from the Team page', { ...row, trainer: { id: 'burke', fullName: 'Karl Burke' } }],
    ['no trainer name', { ...row, trainer: { id: TRAINER } }],
    ['no horse', { ...row, horse: null }],
    ['not an object', 'update'],
  ])('drops an update with %s', (_, value) => {
    expect(readUpdate(value)).toBeUndefined();
  });

  it('skips a video that cannot play yet, and a link that is not secure', () => {
    const update = readUpdate({
      ...row,
      videos: [
        { id: 'v-1', position: 0, seconds: 20, url: null, posterUrl: null },
        { id: 'v-2', position: 1, url: 'http://example.com/clip.mp4' },
        { id: 'v-3', position: 2, url: CLIP, posterUrl: 'javascript:alert(1)' },
      ],
    });
    expect(update?.videos).toEqual([{ url: CLIP, posterUrl: undefined, seconds: undefined }]);
  });

  it('keeps an update whose videos cannot play yet, with no videos', () => {
    expect(readUpdate({ ...row, videos: [{ id: 'v-1', url: null }] })?.videos).toEqual([]);
    expect(readUpdate({ ...row, videos: 'none' })?.videos).toEqual([]);
  });

  it('puts the videos in their order', () => {
    const update = readUpdate({
      ...row,
      videos: [
        { id: 'second', position: 1, url: `${CLIP}?2` },
        { id: 'first', position: 0, url: `${CLIP}?1` },
      ],
    });
    expect(update?.videos.map((video) => video.url)).toEqual([`${CLIP}?1`, `${CLIP}?2`]);
  });

  it('counts nothing for a count of the wrong shape, and likes only on a clear yes', () => {
    const update = readUpdate({ ...row, likeCount: -1, commentCount: '3', likedByMe: 'yes' });
    expect(update).toMatchObject({ likeCount: 0, commentCount: 0, likedByMe: false });
  });
});

describe('readUpdatePage', () => {
  it('drops the bad rows and keeps the rest', () => {
    expect(readUpdatePage({ items: [row, { id: 'bad' }], next: null })).toHaveLength(1);
  });

  it('is nothing when the answer is not a page', () => {
    expect(readUpdatePage([row])).toBeUndefined();
    expect(readUpdatePage(null)).toBeUndefined();
  });
});

describe('loadFeed', () => {
  it('asks for the newest page and reads it', async () => {
    const call = server(yes({ items: [row], next: null }));
    await expect(loadFeed(call)).resolves.toHaveLength(1);
    expect(call).toHaveBeenCalledWith('/updates?limit=50');
  });

  it('says why when our API gives nothing back', async () => {
    await expect(loadFeed(server(no('network')))).rejects.toEqual(new ApiFailure('network'));
  });

  it('treats an answer of the wrong shape as a server problem', async () => {
    await expect(loadFeed(server(yes('not a page')))).rejects.toMatchObject({
      problem: 'unavailable',
    });
  });
});

describe('loadTrainerUpdates', () => {
  it("asks for one trainer account's newest page and reads it", async () => {
    const call = server(yes({ items: [row], next: null }));
    await expect(loadTrainerUpdates(TRAINER, call)).resolves.toHaveLength(1);
    expect(call).toHaveBeenCalledWith(`/updates?trainerId=${TRAINER}&limit=50`);
  });

  it("is an empty list when our server sends none: a trainer asking for another's (R3)", async () => {
    await expect(loadTrainerUpdates(TRAINER, server(yes({ items: [] })))).resolves.toEqual([]);
  });

  it.each(['', 'burke', `${TRAINER}&limit=500`, '../members'])(
    'never sends an id that is not an account id: %p',
    async (id) => {
      const call = server(yes({ items: [row] }));
      await expect(loadTrainerUpdates(id, call)).resolves.toEqual([]);
      expect(call).not.toHaveBeenCalled();
    },
  );

  it('says why when our API gives nothing back, and refuses an answer of the wrong shape', async () => {
    await expect(loadTrainerUpdates(TRAINER, server(no('network')))).rejects.toEqual(
      new ApiFailure('network'),
    );
    await expect(loadTrainerUpdates(TRAINER, server(yes([row])))).rejects.toMatchObject({
      problem: 'unavailable',
    });
  });
});

describe('loadUpdate', () => {
  it('asks for one update by its id', async () => {
    const call = server(yes(row));
    await expect(loadUpdate(ID, call)).resolves.toMatchObject({
      id: ID,
      horse: 'Miss Yechance',
    });
    expect(call).toHaveBeenCalledWith(`/updates/${ID}`);
  });

  it("is null when our server says not found: gone, or another trainer's (R3)", async () => {
    await expect(loadUpdate(ID, server(no('not-found')))).resolves.toBeNull();
  });

  it.each(['', 'burke-miss-yechance', '../updates', `${ID}/like`])(
    'is null without asking for a link that is not an update id: %p',
    async (id) => {
      const call = server(yes(row));
      await expect(loadUpdate(id, call)).resolves.toBeNull();
      expect(call).not.toHaveBeenCalled();
    },
  );

  it('says why when our API gives nothing back', async () => {
    await expect(loadUpdate(ID, server(no('refused')))).rejects.toEqual(new ApiFailure('refused'));
  });

  it('treats an answer of the wrong shape as a server problem', async () => {
    await expect(loadUpdate(ID, server(yes({ id: ID })))).rejects.toMatchObject({
      problem: 'unavailable',
    });
  });
});

describe('updateIdOf', () => {
  it('takes only an id of the shape our server makes', () => {
    expect(updateIdOf(ID)).toBe(ID);
    expect(updateIdOf([ID])).toBeUndefined();
    expect(updateIdOf('sample')).toBeUndefined();
  });

  it("follows our server's rule, version and variant digits included", () => {
    expect(updateIdOf('01900000-0000-0000-0000-0000000000a1')).toBeUndefined();
    expect(updateIdOf('01900000-0000-7000-c000-0000000000a1')).toBeUndefined();
  });
});

describe('feedQuery', () => {
  it('saves the feed under the signed-in person, so nobody else sees that copy', () => {
    expect(feedQuery({ role: 'owner', userId: 'u-1' })).toEqual({
      key: ['updates', 'u-1'],
      on: true,
    });
    expect(feedQuery({ role: 'trainer', userId: 'u-2' }).key).toEqual(['updates', 'u-2']);
  });

  it('does not ask while nobody is signed in', () => {
    expect(feedQuery(undefined).on).toBe(false);
  });
});

describe('trainerUpdatesQuery', () => {
  it("saves one trainer's updates under the person who asks and that trainer", () => {
    expect(trainerUpdatesQuery({ role: 'owner', userId: 'u-1' }, TRAINER)).toEqual({
      key: ['updates', 'u-1', 'trainer', TRAINER],
      id: TRAINER,
      on: true,
    });
  });

  it('does not ask for a link that is not an account id, or while nobody is signed in', () => {
    expect(trainerUpdatesQuery({ role: 'owner', userId: 'u-1' }, 'burke').on).toBe(false);
    expect(trainerUpdatesQuery({ role: 'owner', userId: 'u-1' }, [TRAINER]).on).toBe(false);
    expect(trainerUpdatesQuery(undefined, TRAINER).on).toBe(false);
  });
});
