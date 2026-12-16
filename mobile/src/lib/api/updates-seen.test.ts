import { QueryClient } from '@tanstack/react-query';

import { ApiFailure, type ApiAnswer } from '@/lib/api/client';
import {
  type FeedMoment,
  lastMarkedFor,
  loadUnseenCount,
  markUpdatesSeen,
  mayCountUnseen,
  newestShown,
  readUnseenCount,
  shouldMarkSeen,
  unseenQuery,
} from '@/lib/api/updates-seen';
import { endSession, type Session, startSession } from '@/lib/session';

const answering = (answer: ApiAnswer) =>
  jest.fn(async (_path: string, _request?: unknown) => answer);

// Kept forever, so a test leaves no clean-up timer running after it ends.
const newClient = () => new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });

const owner: Session = { role: 'owner', userId: 'owner-1' };
const admin: Session = { role: 'system_admin', userId: 'admin-1' };
const trainer: Session = { role: 'trainer', userId: 'trainer-1' };

describe('mayCountUnseen', () => {
  it('lets owners and the system admin ask', () => {
    expect(mayCountUnseen(owner)).toBe(true);
    expect(mayCountUnseen(admin)).toBe(true);
  });

  it('never asks for a trainer or for nobody, since our server refuses them', () => {
    expect(mayCountUnseen(trainer)).toBe(false);
    expect(mayCountUnseen(undefined)).toBe(false);
  });
});

describe('unseenQuery', () => {
  it('labels the saved count with the person who asks', () => {
    expect(unseenQuery(owner)).toEqual({ key: ['updates-unseen', 'owner-1'], on: true });
  });

  it('stays off for a trainer', () => {
    expect(unseenQuery(trainer).on).toBe(false);
  });
});

describe('readUnseenCount', () => {
  it('reads the count our server sends, up to its cap of 100', () => {
    expect(readUnseenCount({ count: 3 })).toBe(3);
    expect(readUnseenCount({ count: 0 })).toBe(0);
    expect(readUnseenCount({ count: 100 })).toBe(100);
  });

  it.each([
    ['no count', {}],
    ['a count in words', { count: '3' }],
    ['a negative count', { count: -1 }],
    ['a fraction', { count: 1.5 }],
    ['no object', null],
  ])('gives nothing for %s', (_name, data) => {
    expect(readUnseenCount(data)).toBeUndefined();
  });
});

describe('loadUnseenCount', () => {
  it('asks for the signed-in person’s count', async () => {
    const call = answering({ ok: true, data: { count: 4 } });
    await expect(loadUnseenCount(call)).resolves.toBe(4);
    expect(call).toHaveBeenCalledWith('/updates/unseen-count');
  });

  it('passes on a failed call', async () => {
    const call = answering({ ok: false, problem: 'refused' });
    await expect(loadUnseenCount(call)).rejects.toEqual(new ApiFailure('refused'));
  });

  it('treats an answer of the wrong shape like a busy server', async () => {
    const call = answering({ ok: true, data: { count: 'many' } });
    await expect(loadUnseenCount(call)).rejects.toEqual(new ApiFailure('unavailable'));
  });
});

describe('newestShown', () => {
  it('gives nothing until the feed has loaded', () => {
    expect(newestShown(undefined)).toBeUndefined();
  });

  it('says "none" for an empty feed', () => {
    expect(newestShown([])).toBe('none');
  });

  it('gives the first update, the newest', () => {
    expect(newestShown([{ id: 'u-2' }, { id: 'u-1' }])).toBe('u-2');
  });
});

describe('shouldMarkSeen', () => {
  const opened = 1_000;
  const ready: FeedMoment = {
    newest: 'u-2',
    fetching: false,
    failed: false,
    answeredAt: opened + 5,
    openedAt: opened,
    lastMarked: 'u-1',
  };

  it('marks once a fresh answer from this visit shows a newer update', () => {
    expect(shouldMarkSeen(ready)).toBe(true);
  });

  it.each<[string, Partial<FeedMoment>]>([
    ['the feed has not loaded', { newest: undefined }],
    ['a refresh is still loading over the old copy', { fetching: true }],
    ['the refresh failed and the old copy shows', { failed: true }],
    ['the copy shown is from before this visit', { answeredAt: opened - 1 }],
    ['this newest update was already marked', { lastMarked: 'u-2' }],
  ])('waits when %s', (_name, change) => {
    expect(shouldMarkSeen({ ...ready, ...change })).toBe(false);
  });
});

describe('markUpdatesSeen', () => {
  const key = unseenQuery(owner).key;

  // A sign-out empties what was marked, so each test starts from nothing.
  afterEach(() => {
    startSession(owner);
    endSession();
  });

  it('remembers the newest update marked, per person, only when our server took it', async () => {
    await markUpdatesSeen({
      call: answering({ ok: true, data: null }),
      client: newClient(),
      session: owner,
      newest: 'u-2',
    });
    expect(lastMarkedFor(owner)).toBe('u-2');
    expect(lastMarkedFor(admin)).toBeUndefined();
  });

  it('forgets what was marked at sign-out', async () => {
    startSession(owner);
    await markUpdatesSeen({
      call: answering({ ok: true, data: null }),
      client: newClient(),
      session: owner,
      newest: 'u-2',
    });
    endSession();
    expect(lastMarkedFor(owner)).toBeUndefined();
  });

  it('tells our server and clears the number at once', async () => {
    const client = newClient();
    client.setQueryData(key, 7);
    const call = answering({ ok: true, data: null });
    await markUpdatesSeen({ call, client, session: owner, newest: 'u-1' });
    expect(call).toHaveBeenCalledWith('/updates/seen', { post: {} });
    expect(client.getQueryData(key)).toBe(0);
  });

  it('never calls our server for a trainer', async () => {
    const call = answering({ ok: true, data: null });
    await markUpdatesSeen({ call, client: newClient(), session: trainer, newest: 'u-1' });
    expect(call).not.toHaveBeenCalled();
  });

  it('keeps the number and only logs when the call fails', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const client = newClient();
    client.setQueryData(key, 7);
    await markUpdatesSeen({
      call: answering({ ok: false, problem: 'network' }),
      client,
      session: owner,
      newest: 'u-1',
    });
    expect(client.getQueryData(key)).toBe(7);
    expect(lastMarkedFor(owner)).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
