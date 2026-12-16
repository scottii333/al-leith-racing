import type { ServerUpdate } from '@/lib/api/updates';

import { authorsOf, type FeedPost, postsBy, toFeedPost } from './feed-post';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const KARL = { id: 'acct-karl', name: 'Karl Burke' };
const ANTONIO = { id: 'acct-antonio', name: 'Antonio Cintra' };

const post = (key: string, author = KARL): FeedPost => ({
  key,
  createdAt: '2026-12-16T09:30:00.000Z',
  author,
  horse: 'Miss Yechance',
  media: [],
});

describe('toFeedPost', () => {
  const update: ServerUpdate = {
    id: 'u-1',
    createdAt: '2026-12-16T09:30:00.000Z',
    trainer: KARL,
    horse: { id: 'h-1', name: 'Miss Yechance', key: 'miss-yechance' },
    likeCount: 0,
    commentCount: 0,
    likedByMe: false,
    videos: [{ id: 'v-1', url: 'https://example.com/a.mp4', posterUrl: undefined, seconds: 20 }],
  };

  it("keeps the server id as the post's key and the trainer's account as its author", () => {
    expect(toFeedPost(update)).toEqual({
      key: 'u-1',
      createdAt: update.createdAt,
      author: KARL,
      horse: 'Miss Yechance',
      media: [{ kind: 'video', uri: 'https://example.com/a.mp4', poster: undefined, seconds: 20 }],
    });
  });

  it('has no media while no video can play yet', () => {
    expect(toFeedPost({ ...update, videos: [] }).media).toEqual([]);
  });
});

describe('postsBy', () => {
  it('keeps only the posts of one trainer account, in order', () => {
    const posts = [post('a'), post('b', ANTONIO), post('c')];
    expect(postsBy(posts, KARL.id).map((one) => one.key)).toEqual(['a', 'c']);
    expect(postsBy(posts, 'burke')).toEqual([]);
  });
});

describe('authorsOf', () => {
  it('lists each trainer account once, A to Z', () => {
    const posts = [post('a'), post('b', ANTONIO), post('c')];
    expect(authorsOf(posts)).toEqual([ANTONIO, KARL]);
    expect(authorsOf([])).toEqual([]);
  });
});
