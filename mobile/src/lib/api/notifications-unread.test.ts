import { QueryClient } from '@tanstack/react-query';

import { ApiFailure, type ApiAnswer } from '@/lib/api/client';
import { noticesKey, unreadKey } from '@/lib/api/notifications';
import {
  loadUnreadCount,
  markAllRead,
  readUnreadCount,
  refreshNotices,
} from '@/lib/api/notifications-unread';

const answering = (answer: ApiAnswer) =>
  jest.fn(async (_path: string, _request?: unknown) => answer);

describe('readUnreadCount', () => {
  it('reads the count our server sends', () => {
    expect(readUnreadCount({ count: 3 })).toBe(3);
    expect(readUnreadCount({ count: 0 })).toBe(0);
  });

  it.each([
    ['no count', {}],
    ['a count in words', { count: '3' }],
    ['a negative count', { count: -1 }],
    ['a fraction', { count: 1.5 }],
    ['no object', null],
  ])('gives nothing for %s', (_name, data) => {
    expect(readUnreadCount(data)).toBeUndefined();
  });
});

describe('loadUnreadCount', () => {
  it('asks for the signed-in person’s count', async () => {
    const call = answering({ ok: true, data: { count: 4 } });
    await expect(loadUnreadCount(call)).resolves.toBe(4);
    expect(call).toHaveBeenCalledWith('/notifications/unread-count');
  });

  it('passes on a failed call', async () => {
    const call = answering({ ok: false, problem: 'signed-out' });
    await expect(loadUnreadCount(call)).rejects.toEqual(new ApiFailure('signed-out'));
  });

  it('treats an answer of the wrong shape like a busy server', async () => {
    const call = answering({ ok: true, data: { count: 'many' } });
    await expect(loadUnreadCount(call)).rejects.toEqual(new ApiFailure('unavailable'));
  });
});

describe('markAllRead', () => {
  it('tells our server everything has been seen', async () => {
    const call = answering({ ok: true, data: null });
    await expect(markAllRead(call)).resolves.toBe(true);
    expect(call).toHaveBeenCalledWith('/notifications/read-all', { post: {} });
  });

  it('says no when the call fails, so the next visit tries again', async () => {
    await expect(markAllRead(answering({ ok: false, problem: 'network' }))).resolves.toBe(false);
  });
});

describe('refreshNotices', () => {
  it('marks the bell’s number and the list old, and nothing else', async () => {
    const client = new QueryClient();
    const keys = [unreadKey('p1'), noticesKey('p1'), ['horses', 'p1']];
    keys.forEach((key) => client.setQueryData(key, []));

    await refreshNotices(client);

    expect(keys.map((key) => client.getQueryState(key)?.isInvalidated)).toEqual([
      true,
      true,
      false,
    ]);
    client.clear();
  });
});
