import { ApiFailure, type ApiAnswer, type ApiProblem, type ApiRequest } from '@/lib/api/client';
import {
  countsAsViewer,
  loadViewers,
  markSeen,
  playRecorder,
  readViewer,
  readViewerList,
  recordView,
  viewersDeadEnd,
  viewersListsKey,
  viewersQuery,
} from '@/lib/api/update-views';
import type { ServerUpdate } from '@/lib/api/updates';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const UPDATE = '01900000-0000-7000-8000-0000000000a1';
const TRAINER = '01900000-0000-7000-8000-00000000000c';
const OWNER = '01900000-0000-7000-8000-00000000000d';
const SEEN = '2026-12-16T09:30:00.000Z';
const row = { id: OWNER, fullName: 'Khadija Al Leith', lastSeenAt: SEEN };

const yes = (data: unknown): ApiAnswer => ({ ok: true, data });
const no = (problem: ApiProblem): ApiAnswer => ({ ok: false, problem });
const server = (answer: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(answer));

const trainer = { role: 'trainer', userId: TRAINER } as const;
const owner = { role: 'owner', userId: OWNER } as const;
const admin = { role: 'system_admin', userId: '01900000-0000-7000-8000-00000000000e' } as const;

describe('countsAsViewer (rule R5)', () => {
  it('counts owners and the admin, never trainers or nobody signed in', () => {
    expect(countsAsViewer(owner)).toBe(true);
    expect(countsAsViewer(admin)).toBe(true);
    expect(countsAsViewer(trainer)).toBe(false);
    expect(countsAsViewer(undefined)).toBe(false);
  });
});

describe('recordView', () => {
  it('tells our server about the Play, and says it was kept', async () => {
    const call = server(yes(null));
    await expect(recordView(UPDATE, call)).resolves.toBe(true);
    expect(call).toHaveBeenCalledWith(`/updates/${UPDATE}/views`, { post: {} });
  });

  it('never sends an id our server would refuse', async () => {
    const call = server(yes(null));
    await expect(recordView('../me', call)).resolves.toBe(false);
    await expect(recordView(undefined, call)).resolves.toBe(false);
    expect(call).not.toHaveBeenCalled();
  });

  it('never throws, even when the call itself fails', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const call = jest.fn(() => Promise.reject(new Error('no pass')));
    await expect(recordView(UPDATE, call)).resolves.toBe(false);
    await expect(recordView(UPDATE, server(no('network')))).resolves.toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe('playRecorder (the Play button)', () => {
  const flush = () => new Promise<void>((done) => setImmediate(done));

  it("sends an owner's or the admin's Play, then marks it watched once our server kept it", async () => {
    for (const session of [owner, admin]) {
      const send = jest.fn(() => Promise.resolve(true));
      const onSeen = jest.fn();
      playRecorder(session, send, onSeen)(UPDATE);
      await flush();
      expect(send).toHaveBeenCalledWith(UPDATE);
      expect(onSeen).toHaveBeenCalledWith(UPDATE);
    }
  });

  it('marks nothing when our server did not keep the Play', async () => {
    const onSeen = jest.fn();
    playRecorder(owner, () => Promise.resolve(false), onSeen)(UPDATE);
    await flush();
    expect(onSeen).not.toHaveBeenCalled();
  });

  it("never sends a trainer's Play or one with nobody signed in (rule R5)", () => {
    const send = jest.fn(() => Promise.resolve(true));
    playRecorder(trainer, send, jest.fn())(UPDATE);
    playRecorder(undefined, send, jest.fn())(UPDATE);
    expect(send).not.toHaveBeenCalled();
  });
});

describe('markSeen', () => {
  const update = (id: string, seenByMe = false): ServerUpdate => ({
    id,
    createdAt: SEEN,
    trainer: { id: TRAINER, name: 'Karl Burke' },
    horse: 'Miss Yechance',
    likeCount: 0,
    commentCount: 0,
    likedByMe: false,
    seenByMe,
    videos: [],
  });
  const other = '01900000-0000-7000-8000-0000000000a2';

  it('marks the update watched in a saved list, and leaves the others', () => {
    expect(markSeen([update(UPDATE), update(other)], UPDATE)).toEqual([
      update(UPDATE, true),
      update(other),
    ]);
  });

  it('marks one saved update, and leaves "not found" and nothing saved alone', () => {
    expect(markSeen(update(UPDATE), UPDATE)).toEqual(update(UPDATE, true));
    expect(markSeen(update(other), UPDATE)).toEqual(update(other));
    expect(markSeen(null, UPDATE)).toBeNull();
    expect(markSeen(undefined, UPDATE)).toBeUndefined();
  });
});

describe('readViewer', () => {
  it('reads a viewer by account id, full name and the time they last pressed Play', () => {
    expect(readViewer(row)).toEqual({ id: OWNER, name: 'Khadija Al Leith', at: Date.parse(SEEN) });
  });

  it.each([
    ['an id that is not an account id', { ...row, id: 'khadija' }],
    ['no name', { ...row, fullName: ' ' }],
    ['no time', { id: OWNER, fullName: 'Khadija Al Leith' }],
    ['a time that is not a date', { ...row, lastSeenAt: 'yesterday' }],
    ['not an object', 'Khadija Al Leith'],
  ])('drops a viewer with %s', (_, value) => {
    expect(readViewer(value)).toBeUndefined();
  });
});

describe('readViewerList', () => {
  it('drops the bad rows and keeps the rest, newest first as sent', () => {
    const older = { ...row, id: admin.userId, fullName: 'Test Admin', lastSeenAt: '2026-12-15' };
    expect(readViewerList({ items: [row, { id: 'bad' }, older] })?.map((one) => one.id)).toEqual([
      OWNER,
      admin.userId,
    ]);
  });

  it('is nothing when the answer is not a list', () => {
    expect(readViewerList([row])).toBeUndefined();
    expect(readViewerList(null)).toBeUndefined();
  });
});

describe('loadViewers', () => {
  it('asks our server who watched the update', async () => {
    const call = server(yes({ items: [row] }));
    await expect(loadViewers(UPDATE, call)).resolves.toHaveLength(1);
    expect(call).toHaveBeenCalledWith(`/updates/${UPDATE}/views`);
  });

  it('says why when our API refuses, cannot find it or cannot be reached', async () => {
    await expect(loadViewers(UPDATE, server(no('refused')))).rejects.toEqual(
      new ApiFailure('refused'),
    );
    await expect(loadViewers(UPDATE, server(no('not-found')))).rejects.toEqual(
      new ApiFailure('not-found'),
    );
    await expect(loadViewers(UPDATE, server(no('network')))).rejects.toEqual(
      new ApiFailure('network'),
    );
  });

  it('treats an answer of the wrong shape as our server being unavailable', async () => {
    await expect(loadViewers(UPDATE, server(yes([row])))).rejects.toEqual(
      new ApiFailure('unavailable'),
    );
  });

  it('never sends an id our server would refuse', async () => {
    const call = server(yes({ items: [] }));
    await expect(loadViewers('../me', call)).rejects.toEqual(new ApiFailure('not-found'));
    expect(call).not.toHaveBeenCalled();
  });
});

describe('viewersQuery (rule R5)', () => {
  const own = { id: UPDATE, trainerId: TRAINER };

  it('asks only for the trainer who posted, saved under their own account', () => {
    expect(viewersQuery(trainer, own)).toEqual({
      key: ['update-views', TRAINER, UPDATE],
      id: UPDATE,
      on: true,
      ask: true,
    });
  });

  it("waits while the update is scrolled away, and refreshes with all of the person's lists", () => {
    expect(viewersQuery(trainer, own, false)).toMatchObject({ on: true, ask: false });
    expect(viewersQuery(trainer, own).key.slice(0, 2)).toEqual([...viewersListsKey(TRAINER)]);
  });

  it('never asks for another trainer, an owner, the admin or nobody', () => {
    expect(viewersQuery({ role: 'trainer', userId: OWNER }, own).on).toBe(false);
    expect(viewersQuery(owner, own).on).toBe(false);
    expect(viewersQuery(admin, own).on).toBe(false);
    expect(viewersQuery(undefined, own).on).toBe(false);
    expect(viewersQuery(owner, own).ask).toBe(false);
  });

  it('never asks for an id our server would refuse', () => {
    expect(viewersQuery(trainer, { id: 'u-1', trainerId: TRAINER }).on).toBe(false);
    expect(viewersQuery(trainer, undefined).on).toBe(false);
  });
});

describe('viewersDeadEnd', () => {
  it('offers no Try again when the update is gone or our server refuses', () => {
    expect(viewersDeadEnd(new ApiFailure('not-found'))).toBe('gone');
    expect(viewersDeadEnd(new ApiFailure('refused'))).toBe('refused');
  });

  it('leaves Try again for a problem that may pass', () => {
    expect(viewersDeadEnd(new ApiFailure('network'))).toBeUndefined();
    expect(viewersDeadEnd(new ApiFailure('unavailable'))).toBeUndefined();
    expect(viewersDeadEnd(null)).toBeUndefined();
  });
});
