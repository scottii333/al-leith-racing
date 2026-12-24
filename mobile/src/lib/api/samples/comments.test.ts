import { loadReplies } from '@/lib/api/comment-replies';
import {
  editComment,
  loadComments,
  readCommentsPage,
  removeComment,
  sendComment,
} from '@/lib/api/comments';
import { ApiFailure } from '@/lib/api/client';

import samples from '../../../../../backend/samples/comments.json';

import { sampleBook, sampleId, samplePhoto } from './sample-book';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const { answerOf, ask, unread } = sampleBook(samples);

const UPDATE = sampleId(21);
const comments = [
  {
    id: sampleId(31),
    author: {
      id: sampleId(1),
      name: 'Olivia Owner',
      role: 'owner',
      photoUrl: samplePhoto('profiles', 1, 801),
    },
    text: 'She looks ready.',
    at: Date.parse('2026-06-07T08:00:00.000Z'),
    edited: true,
    replyCount: 2,
  },
  {
    id: sampleId(32),
    author: { id: sampleId(3), name: 'Tara Trainer', role: 'trainer' },
    text: 'Well done.',
    at: Date.parse('2026-06-09T08:00:00.000Z'),
    edited: false,
    replyCount: 0,
  },
];

describe('comments, as our server answers them', () => {
  it('reads the comments, page after page', async () => {
    await expect(
      ask('the comments', ({ call }) => loadComments(UPDATE, null, call)),
    ).resolves.toEqual({ comments, next: null });
    const first = readCommentsPage(answerOf('the comments, a page with more'));
    expect(first?.comments).toEqual(comments.slice(0, 1));
    await expect(
      ask('the comments, the next page', ({ call }) =>
        loadComments(UPDATE, first?.next ?? null, call),
      ),
    ).resolves.toEqual({ comments: comments.slice(1), next: null });
  });

  it('reads the replies', async () => {
    const reply = { edited: false, replyCount: 0 };
    await expect(
      ask('the replies', ({ call }) => loadReplies(UPDATE, sampleId(31), null, call)),
    ).resolves.toEqual({
      comments: [
        {
          ...reply,
          id: sampleId(41),
          author: {
            id: sampleId(2),
            name: 'Thomas Trainer',
            role: 'trainer',
            photoUrl: samplePhoto('profiles', 2, 802),
          },
          text: 'She is.',
          at: Date.parse('2026-06-10T08:00:00.000Z'),
        },
        {
          ...reply,
          id: sampleId(42),
          author: {
            id: sampleId(4),
            name: 'Adam Admin',
            role: 'system_admin',
            photoUrl: samplePhoto('profiles', 4, 804),
          },
          text: 'Good news.',
          at: Date.parse('2026-06-11T08:00:00.000Z'),
        },
      ],
      next: null,
    });
  });

  it('says when the update is gone', async () => {
    await expect(
      ask('the comments of an update that is gone', ({ call }) =>
        loadComments(sampleId(29), null, call),
      ),
    ).rejects.toEqual(new ApiFailure('not-found'));
  });
});

describe('comments, as our server takes them', () => {
  it('sends a comment and a reply', async () => {
    await expect(
      ask('send a comment', ({ call }) =>
        sendComment(UPDATE, 'See you at Meydan.', call, { clientId: sampleId(51) }),
      ),
    ).resolves.toBe('sent');
    const ids = { parentId: sampleId(31), clientId: sampleId(52) };
    await expect(
      ask('send a reply', ({ call }) => sendComment(UPDATE, 'Thank you.', call, ids)),
    ).resolves.toBe('sent');
  });

  it('changes and removes a comment', async () => {
    await expect(
      ask('change a comment', ({ call }) =>
        editComment(UPDATE, sampleId(31), 'She looks ready to run.', call),
      ),
    ).resolves.toBe('sent');
    await expect(
      ask('remove a comment', ({ call }) => removeComment(UPDATE, sampleId(31), call)),
    ).resolves.toBe('removed');
  });
});

it('reads every sample', () => expect(unread()).toEqual([]));
