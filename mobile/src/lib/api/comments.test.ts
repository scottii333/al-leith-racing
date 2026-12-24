import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import {
  cleanComment,
  COMMENT_MAX,
  COMMENTS_PER_PAGE,
  commentsDeadEnd,
  commentsOf,
  commentsQuery,
  loadComments,
  readComment,
  readCommentsPage,
  sendComment,
} from '@/lib/api/comments';
import type { Session } from '@/lib/session';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const UPDATE = '01900000-0000-7000-8000-0000000000a1';
const FIRST = '01900000-0000-7000-8000-0000000000c1';
const SECOND = '01900000-0000-7000-8000-0000000000c2';
const KHADIJA = '01900000-0000-7000-8000-0000000000b1';
const KARL = '01900000-0000-7000-8000-0000000000b2';
const AT = '2026-12-16T09:30:00.000Z';

// The shape our server sends (backend/src/updates/update-comments.service.ts, toView).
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

describe('cleanComment', () => {
  it('trims, refuses an empty one and cuts to the limit', () => {
    expect(cleanComment('  Well done  ')).toBe('Well done');
    expect(cleanComment('   ')).toBeUndefined();
    expect(cleanComment('a'.repeat(COMMENT_MAX + 20))).toHaveLength(COMMENT_MAX);
  });

  it('never cuts an emoji in half', () => {
    const cut = cleanComment(`${'a'.repeat(COMMENT_MAX - 1)}\u{1F40E}`);
    expect(cut).toBe('a'.repeat(COMMENT_MAX - 1));
    expect(cleanComment(`${'a'.repeat(COMMENT_MAX - 2)}\u{1F40E}`)).toHaveLength(COMMENT_MAX);
  });
});

describe('readComment', () => {
  it('keeps who wrote it, the words and when, and never more', () => {
    expect(readComment({ ...row(FIRST, 'Lovely'), email: 'k@example.com' })).toEqual({
      id: FIRST,
      author: { id: KHADIJA, name: 'Khadija' },
      text: 'Lovely',
      at: Date.parse(AT),
      edited: false,
      replyCount: 0,
    });
  });

  it("reads the writer's role, and leaves it out when unknown or from an older server", () => {
    const withRole = (role: unknown) =>
      readComment(row(FIRST, 'Lovely', { id: KHADIJA, fullName: 'Khadija', role } as never));
    expect(withRole('system_admin')?.author.role).toBe('system_admin');
    expect(withRole('owner')?.author.role).toBe('owner');
    expect(withRole('user')?.author.role).toBeUndefined();
    expect(withRole(undefined)?.author.role).toBeUndefined();
  });

  it('says when the writer changed the words', () => {
    expect(readComment({ ...row(FIRST, 'Lovely'), editedAt: AT })?.edited).toBe(true);
    expect(readComment({ ...row(FIRST, 'Lovely'), editedAt: null })?.edited).toBe(false);
  });

  it('drops a row with a bad id, no author, no words or no date', () => {
    expect(readComment({ ...row('x', 'Lovely') })).toBeUndefined();
    expect(readComment({ ...row(FIRST, 'Lovely'), author: null })).toBeUndefined();
    expect(
      readComment({ ...row(FIRST, 'Lovely', { id: 'x', fullName: 'Khadija' }) }),
    ).toBeUndefined();
    expect(readComment({ ...row(FIRST, '') })).toBeUndefined();
    expect(readComment({ ...row(FIRST, 'Lovely'), createdAt: 'yesterday' })).toBeUndefined();
    expect(readComment(null)).toBeUndefined();
  });
});

describe('readCommentsPage', () => {
  it('reads the rows and the next cursor, dropping only the bad rows', () => {
    const page = readCommentsPage({
      items: [row(FIRST, 'One'), { id: 1 }, row(SECOND, 'Two')],
      next: SECOND,
    });
    expect(page?.comments.map((comment) => comment.text)).toEqual(['One', 'Two']);
    expect(page?.next).toBe(SECOND);
    expect(readCommentsPage({ items: [], next: null })).toEqual({ comments: [], next: null });
  });

  it('refuses an answer that is not a page, or a cursor our server would not make', () => {
    expect(readCommentsPage([row(FIRST, 'One')])).toBeUndefined();
    expect(readCommentsPage({ items: [] })).toBeUndefined();
    expect(readCommentsPage({ items: [], next: 'drop table' })).toBeUndefined();
  });
});

describe('loadComments', () => {
  it('asks for the first page, then the page after the cursor', async () => {
    const call = answer({ ok: true, data: { items: [], next: null } });
    await loadComments(UPDATE, null, call);
    expect(call).toHaveBeenLastCalledWith(`/updates/${UPDATE}/comments?limit=${COMMENTS_PER_PAGE}`);
    await loadComments(UPDATE, FIRST, call);
    expect(call).toHaveBeenLastCalledWith(
      `/updates/${UPDATE}/comments?limit=${COMMENTS_PER_PAGE}&after=${FIRST}`,
    );
  });

  it('never sends an id our server would refuse', async () => {
    const call = answer({ ok: true, data: null });
    await expect(loadComments('../members', null, call)).rejects.toEqual(
      new ApiFailure('not-found'),
    );
    expect(call).not.toHaveBeenCalled();
  });

  it('passes on the problem, and treats a wrong shape as a busy server', async () => {
    await expect(
      loadComments(UPDATE, null, answer({ ok: false, problem: 'not-found' })),
    ).rejects.toEqual(new ApiFailure('not-found'));
    await expect(loadComments(UPDATE, null, answer({ ok: true, data: [] }))).rejects.toEqual(
      new ApiFailure('unavailable'),
    );
  });
});

describe('sendComment', () => {
  it('sends the trimmed words to the update and says it was kept', async () => {
    const call = answer({ ok: true, data: row(FIRST, 'Lovely') });
    await expect(sendComment(UPDATE, '  Lovely  ', call)).resolves.toBe('sent');
    expect(call).toHaveBeenLastCalledWith(`/updates/${UPDATE}/comments`, {
      post: { body: 'Lovely' },
    });
  });

  it('sends the same send id along, so a repeat is saved once', async () => {
    const call = answer({ ok: true, data: row(FIRST, 'Lovely') });
    const clientId = '01900000-0000-7000-8000-0000000000d1';
    await sendComment(UPDATE, 'Lovely', call, { parentId: SECOND, clientId });
    expect(call).toHaveBeenLastCalledWith(`/updates/${UPDATE}/comments`, {
      post: { body: 'Lovely', parentId: SECOND, clientId },
    });
    await expect(sendComment(UPDATE, 'Lovely', call, { clientId: 'nope' })).resolves.toBe(
      'refused',
    );
  });

  it('sends nothing for empty words or an id our server would refuse', async () => {
    const call = answer({ ok: true, data: null });
    await expect(sendComment(UPDATE, '   ', call)).resolves.toBe('refused');
    await expect(sendComment('../members', 'Lovely', call)).resolves.toBe('refused');
    expect(call).not.toHaveBeenCalled();
  });

  it('says what went wrong: the update is gone, signed out, or no connection', async () => {
    await expect(
      sendComment(UPDATE, 'Hi', answer({ ok: false, problem: 'not-found' })),
    ).resolves.toBe('not-found');
    await expect(
      sendComment(UPDATE, 'Hi', answer({ ok: false, problem: 'signed-out' })),
    ).resolves.toBe('signed-out');
    await expect(
      sendComment(UPDATE, 'Hi', answer({ ok: false, problem: 'network' })),
    ).resolves.toBe('network');
    await expect(
      sendComment(UPDATE, 'Hi', answer({ ok: false, problem: 'refused' })),
    ).resolves.toBe('refused');
    await expect(
      sendComment(
        UPDATE,
        'Hi',
        answer({ ok: false, problem: 'refused', code: 'words_not_allowed' }),
      ),
    ).resolves.toBe('words');
  });
});

describe('commentsQuery', () => {
  it('saves the list under the person who asks, and asks only when signed in with a real id', () => {
    expect(commentsQuery(session, UPDATE)).toEqual({
      key: ['update-comments', KARL, UPDATE],
      id: UPDATE,
      on: true,
    });
    expect(commentsQuery(undefined, UPDATE).on).toBe(false);
    expect(commentsQuery(session, 'not-an-id').on).toBe(false);
  });
});

describe('commentsOf', () => {
  it('joins the pages in order and shows no comment twice', () => {
    const one = readComment(row(FIRST, 'One'))!;
    const two = readComment(row(SECOND, 'Two'))!;
    const data = {
      pages: [
        { comments: [one], next: SECOND },
        { comments: [one, two], next: null },
      ],
      pageParams: [null, SECOND],
    };
    expect(commentsOf(data)).toEqual([one, two]);
    expect(commentsOf(undefined)).toBeUndefined();
  });
});

describe('commentsDeadEnd', () => {
  it('stops trying for a removed update or a refusal, never for a lost connection', () => {
    expect(commentsDeadEnd(new ApiFailure('not-found'))).toBe('gone');
    expect(commentsDeadEnd(new ApiFailure('refused'))).toBe('refused');
    expect(commentsDeadEnd(new ApiFailure('network'))).toBeUndefined();
    expect(commentsDeadEnd(new Error('boom'))).toBeUndefined();
  });
});
