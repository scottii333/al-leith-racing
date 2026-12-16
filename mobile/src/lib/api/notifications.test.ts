import { ApiFailure, type ApiAnswer } from '@/lib/api/client';
import { loadUnreadCount, readUnreadCount } from '@/lib/api/notifications';

const answering = (answer: ApiAnswer) => jest.fn(async (_path: string) => answer);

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
