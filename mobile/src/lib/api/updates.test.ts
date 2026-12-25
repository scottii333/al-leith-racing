import { ApiFailure, type ApiAnswer, type ApiProblem, type ApiRequest } from '@/lib/api/client';
import {
  loadTrainerUpdates,
  loadUpdate,
  loadUpdatePage,
  readUpdate,
  readUpdatePage,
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
  seenByMe: true,
  description: 'Morning gallop',
  feeling: 'proud',
  media: [{ id: 'v-1', kind: 'video', position: 0, seconds: 20, url: CLIP, posterUrl: STILL }],
};

const yes = (data: unknown): ApiAnswer => ({ ok: true, data });
const no = (problem: ApiProblem): ApiAnswer => ({ ok: false, problem });
const server = (answer: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(answer));

describe('readUpdate', () => {
  it('reads an update with its trainer account, horse, words, feeling and files', () => {
    expect(readUpdate(row)).toEqual({
      id: ID,
      createdAt: row.createdAt,
      trainer: { id: TRAINER, name: 'Karl Burke' },
      horse: 'Miss Yechance',
      horseId: 'h-1',
      description: 'Morning gallop',
      feeling: 'proud',
      likeCount: 2,
      commentCount: 1,
      likedByMe: true,
      seenByMe: true,
      media: [{ id: 'v-1', kind: 'video', url: CLIP, posterUrl: STILL, seconds: 20 }],
    });
  });

  it.each([
    ['no id', { ...row, id: undefined }],
    ['an id that is not one', { ...row, id: 'burke-miss-yechance' }],
    ['no date', { ...row, createdAt: 'yesterday' }],
    ['a trainer from the Team page', { ...row, trainer: { id: 'burke', fullName: 'Karl Burke' } }],
    ['no trainer name', { ...row, trainer: { id: TRAINER } }],
    ['not an object', 'update'],
  ])('drops an update with %s', (_, value) => {
    expect(readUpdate(value)).toBeUndefined();
  });

  it('counts nothing for a count of the wrong shape, and likes only on a clear yes', () => {
    const update = readUpdate({ ...row, likeCount: -1, commentCount: '3', likedByMe: 'yes' });
    expect(update).toMatchObject({ likeCount: 0, commentCount: 0, likedByMe: false });
  });

  it('counts an update as watched only on a clear yes from our server, for the Unseen filter', () => {
    expect(readUpdate({ ...row, seenByMe: 'yes' })?.seenByMe).toBe(false);
    expect(readUpdate({ ...row, seenByMe: undefined })?.seenByMe).toBe(false);
    expect(readUpdate({ ...row, seenByMe: true })?.seenByMe).toBe(true);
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

describe('loadUpdatePage', () => {
  it('reads a page and where the next one starts', async () => {
    const call = server(yes({ items: [row], next: ID }));
    await expect(loadUpdatePage('/updates?limit=50', call)).resolves.toMatchObject({
      updates: [{ id: ID }],
      next: ID,
    });
    expect(call).toHaveBeenCalledWith('/updates?limit=50');
  });

  it.each([
    ['no mark', null],
    ['a mark that is not an update id', `${ID}&limit=500`],
    ['a mark of the wrong kind', 50],
  ])('is the last page with %s', async (_, next) => {
    const page = await loadUpdatePage('/updates', server(yes({ items: [row], next })));
    expect(page.next).toBeNull();
  });

  it('says why when our API gives nothing back', async () => {
    await expect(loadUpdatePage('/updates', server(no('network')))).rejects.toEqual(
      new ApiFailure('network'),
    );
  });

  it('treats an answer of the wrong shape as a server problem', async () => {
    await expect(loadUpdatePage('/updates', server(yes('not a page')))).rejects.toMatchObject({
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
