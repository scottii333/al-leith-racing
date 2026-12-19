import { ApiFailure, type ApiAnswer, type ApiRequest } from '@/lib/api/client';
import { loadReplies, REPLIES_PER_PAGE, repliesQuery } from '@/lib/api/comment-replies';
import { commentsQuery, readComment, sendComment } from '@/lib/api/comments';
import type { Session } from '@/lib/session';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const UPDATE = '01900000-0000-7000-8000-0000000000a1';
const PARENT = '01900000-0000-7000-8000-0000000000c1';
const FIRST = '01900000-0000-7000-8000-0000000000c2';
const SECOND = '01900000-0000-7000-8000-0000000000c3';
const KHADIJA = '01900000-0000-7000-8000-0000000000b1';
const KARL = '01900000-0000-7000-8000-0000000000b2';
const AT = '2026-12-16T09:30:00.000Z';

// The shape our server sends for a comment and for a reply (a reply's replyCount is 0).
const row = (id: string, body: string, replyCount = 0) => ({
  id,
  body,
  createdAt: AT,
  editedAt: null,
  replyCount,
  author: { id: KHADIJA, fullName: 'Khadija' },
});

const answer = (result: ApiAnswer) =>
  jest.fn((_path: string, _request?: ApiRequest) => Promise.resolve(result));

const session: Session = { userId: KARL, role: 'trainer', fullName: 'Karl Burke' };

describe('reading how many replies a comment has', () => {
  it('keeps the count, and says 0 when our server sent none or nonsense', () => {
    expect(readComment(row(PARENT, 'Lovely', 3))?.replyCount).toBe(3);
    expect(readComment({ ...row(PARENT, 'Lovely'), replyCount: undefined })?.replyCount).toBe(0);
    expect(readComment({ ...row(PARENT, 'Lovely'), replyCount: 'many' })?.replyCount).toBe(0);
    expect(readComment({ ...row(PARENT, 'Lovely'), replyCount: -2 })?.replyCount).toBe(0);
  });
});

describe('loadReplies', () => {
  it('asks for the first page of that comment, then the page after the cursor', async () => {
    const call = answer({ ok: true, data: { items: [], next: null } });
    await loadReplies(UPDATE, PARENT, null, call);
    expect(call).toHaveBeenLastCalledWith(
      `/updates/${UPDATE}/comments/${PARENT}/replies?limit=${REPLIES_PER_PAGE}`,
    );
    await loadReplies(UPDATE, PARENT, FIRST, call);
    expect(call).toHaveBeenLastCalledWith(
      `/updates/${UPDATE}/comments/${PARENT}/replies?limit=${REPLIES_PER_PAGE}&after=${FIRST}`,
    );
  });

  it('reads the replies in order with the cursor of the next page', async () => {
    const call = answer({
      ok: true,
      data: { items: [row(FIRST, 'One'), { id: 1 }, row(SECOND, 'Two')], next: SECOND },
    });
    const page = await loadReplies(UPDATE, PARENT, null, call);
    expect(page.comments.map((reply) => reply.text)).toEqual(['One', 'Two']);
    expect(page.comments.every((reply) => reply.replyCount === 0)).toBe(true);
    expect(page.next).toBe(SECOND);
  });

  it('never sends an id our server would refuse', async () => {
    const call = answer({ ok: true, data: null });
    await expect(loadReplies('../members', PARENT, null, call)).rejects.toEqual(
      new ApiFailure('not-found'),
    );
    await expect(loadReplies(UPDATE, 'x', null, call)).rejects.toEqual(new ApiFailure('not-found'));
    expect(call).not.toHaveBeenCalled();
  });

  it('passes on the problem, and treats a wrong shape as a busy server', async () => {
    await expect(
      loadReplies(UPDATE, PARENT, null, answer({ ok: false, problem: 'not-found' })),
    ).rejects.toEqual(new ApiFailure('not-found'));
    await expect(loadReplies(UPDATE, PARENT, null, answer({ ok: true, data: [] }))).rejects.toEqual(
      new ApiFailure('unavailable'),
    );
  });
});

describe('repliesQuery', () => {
  it('saves the replies under the comments, so renewing the comments renews them', () => {
    const replies = repliesQuery(session, UPDATE, PARENT);
    const comments = commentsQuery(session, UPDATE);
    expect(replies.key).toEqual(['update-comments', KARL, UPDATE, 'replies', PARENT]);
    expect(replies.key.slice(0, comments.key.length)).toEqual(comments.key);
    expect(replies.on).toBe(true);
  });

  it('asks only when signed in with real ids', () => {
    expect(repliesQuery(undefined, UPDATE, PARENT).on).toBe(false);
    expect(repliesQuery(session, 'x', PARENT).on).toBe(false);
    expect(repliesQuery(session, UPDATE, 'x').on).toBe(false);
  });
});

describe('sending a reply', () => {
  it('sends the words with the id of the comment answered', async () => {
    const call = answer({ ok: true, data: row(FIRST, 'Thank you') });
    await expect(sendComment(UPDATE, '  Thank you  ', call, { parentId: PARENT })).resolves.toBe(
      'sent',
    );
    expect(call).toHaveBeenLastCalledWith(`/updates/${UPDATE}/comments`, {
      post: { body: 'Thank you', parentId: PARENT },
    });
  });

  it('sends no parent for a plain comment, and nothing for a parent id our server would refuse', async () => {
    const call = answer({ ok: true, data: row(FIRST, 'Hi') });
    await sendComment(UPDATE, 'Hi', call);
    expect(call).toHaveBeenLastCalledWith(`/updates/${UPDATE}/comments`, { post: { body: 'Hi' } });
    call.mockClear();
    await expect(sendComment(UPDATE, 'Hi', call, { parentId: 'x' })).resolves.toBe('refused');
    expect(call).not.toHaveBeenCalled();
  });

  it('says the comment answered is gone when our server cannot find it', async () => {
    await expect(
      sendComment(UPDATE, 'Hi', answer({ ok: false, problem: 'not-found' }), {
        parentId: PARENT,
      }),
    ).resolves.toBe('not-found');
  });
});
