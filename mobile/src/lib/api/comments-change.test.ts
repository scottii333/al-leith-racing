import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import {
  editComment,
  mayEditComment,
  mayRemoveComment,
  readComment,
  removeComment,
} from '@/lib/api/comments';
import type { Session } from '@/lib/session';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const UPDATE = '01900000-0000-7000-8000-0000000000a1';
const FIRST = '01900000-0000-7000-8000-0000000000c1';
const SECOND = '01900000-0000-7000-8000-0000000000c2';
const KHADIJA = '01900000-0000-7000-8000-0000000000b1';
const KARL = '01900000-0000-7000-8000-0000000000b2';
const AT = '2026-12-16T09:30:00.000Z';

const row = (id: string, body: string, author = { id: KHADIJA, fullName: 'Khadija' }) => ({
  id,
  body,
  createdAt: AT,
  editedAt: null,
  author,
});

const answer = (result: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(result));

const session: Session = { userId: KARL, role: 'trainer', fullName: 'Karl Burke' };

const mine = readComment(row(FIRST, 'Mine', { id: KARL, fullName: 'Karl Burke' }))!;
const theirs = readComment(row(SECOND, 'Theirs'))!;
const admin: Session = {
  userId: '01900000-0000-7000-8000-0000000000b3',
  role: 'system_admin',
  fullName: 'App Dev',
};

describe('who may change a comment', () => {
  it('lets only the writer edit, never the admin', () => {
    expect(mayEditComment(session, mine)).toBe(true);
    expect(mayEditComment(session, theirs)).toBe(false);
    expect(mayEditComment(admin, theirs)).toBe(false);
    expect(mayEditComment(undefined, mine)).toBe(false);
  });

  it('lets the writer and the admin remove', () => {
    expect(mayRemoveComment(session, mine)).toBe(true);
    expect(mayRemoveComment(session, theirs)).toBe(false);
    expect(mayRemoveComment(admin, theirs)).toBe(true);
    expect(mayRemoveComment(undefined, theirs)).toBe(false);
  });
});

describe('editComment', () => {
  it('sends the trimmed words to that comment and says it was kept', async () => {
    const call = answer({ ok: true, data: row(FIRST, 'New') });
    await expect(editComment(UPDATE, FIRST, '  New  ', call)).resolves.toBe('sent');
    expect(call).toHaveBeenLastCalledWith(`/updates/${UPDATE}/comments/${FIRST}`, {
      patch: { body: 'New' },
    });
  });

  it('sends nothing for empty words or an id our server would refuse', async () => {
    const call = answer({ ok: true, data: null });
    await expect(editComment(UPDATE, FIRST, '  ', call)).resolves.toBe('refused');
    await expect(editComment(UPDATE, 'x', 'New', call)).resolves.toBe('refused');
    expect(call).not.toHaveBeenCalled();
  });

  it('says it is gone, or why it was refused', async () => {
    await expect(
      editComment(UPDATE, FIRST, 'Hi', answer({ ok: false, problem: 'not-found' })),
    ).resolves.toBe('not-found');
    await expect(
      editComment(UPDATE, FIRST, 'Hi', answer({ ok: false, problem: 'refused' })),
    ).resolves.toBe('refused');
  });
});

describe('removeComment', () => {
  it('sends a DELETE for that comment and says it was removed', async () => {
    const call = answer({ ok: true, data: null });
    await expect(removeComment(UPDATE, FIRST, call)).resolves.toBe('removed');
    expect(call).toHaveBeenLastCalledWith(`/updates/${UPDATE}/comments/${FIRST}`, { remove: true });
  });

  it('counts an already removed comment as removed, and never sends a bad id', async () => {
    await expect(
      removeComment(UPDATE, FIRST, answer({ ok: false, problem: 'not-found' })),
    ).resolves.toBe('removed');
    const call = answer({ ok: true, data: null });
    await expect(removeComment('x', FIRST, call)).resolves.toBe('refused');
    expect(call).not.toHaveBeenCalled();
  });

  it('says why it was refused or not reached', async () => {
    await expect(
      removeComment(UPDATE, FIRST, answer({ ok: false, problem: 'refused' })),
    ).resolves.toBe('refused');
    await expect(
      removeComment(UPDATE, FIRST, answer({ ok: false, problem: 'network' })),
    ).resolves.toBe('network');
  });
});
