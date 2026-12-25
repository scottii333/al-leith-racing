import type { ServerUpdate } from '@/lib/api/updates';

import { type FeedPost, postsBy, toFeedPost, trainersToTick } from './feed-post';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const KARL = { id: 'acct-karl', name: 'Karl Burke' };
const ANTONIO = { id: 'acct-antonio', name: 'Antonio Cintra' };

const post = (key: string, author = KARL): FeedPost => ({
  key,
  createdAt: '2026-12-16T09:30:00.000Z',
  author,
  horse: 'Miss Yechance',
  media: [],
  likes: { count: 0, mine: false },
  comments: 0,
});

describe('toFeedPost', () => {
  const update: ServerUpdate = {
    id: 'u-1',
    createdAt: '2026-12-16T09:30:00.000Z',
    trainer: KARL,
    horse: 'Miss Yechance',
    horseId: 'h-1',
    editedAt: '2026-12-17T10:00:00.000Z',
    likeCount: 2,
    commentCount: 3,
    likedByMe: true,
    seenByMe: false,
    description: 'Morning gallop',
    feeling: 'proud',
    media: [
      {
        id: 'm-1',
        kind: 'video',
        url: 'https://example.com/a.mp4',
        posterUrl: undefined,
        seconds: 20,
      },
      { id: 'm-2', kind: 'photo', url: 'https://example.com/b.jpg' },
    ],
  };

  it("keeps the server id as the post's key, the trainer's account as its author, the likes and the comment count", () => {
    expect(toFeedPost(update)).toEqual({
      key: 'u-1',
      createdAt: update.createdAt,
      editedAt: '2026-12-17T10:00:00.000Z',
      author: KARL,
      horse: 'Miss Yechance',
      description: 'Morning gallop',
      feeling: 'proud',
      media: [
        {
          kind: 'video',
          uri: 'https://example.com/a.mp4',
          poster: undefined,
          seconds: 20,
        },
        { kind: 'photo', uri: 'https://example.com/b.jpg' },
      ],
      likes: { count: 2, mine: true },
      comments: 3,
    });
  });

  it('leaves out a photo or video with no link, which cannot be shown', () => {
    const media: ServerUpdate['media'] = [
      { id: 'm-1', kind: 'video', seconds: 20 },
      { id: 'm-2', kind: 'photo', url: 'https://example.com/b.jpg' },
      { id: 'm-3', kind: 'photo' },
    ];
    expect(toFeedPost({ ...update, media }).media).toEqual([
      { kind: 'photo', uri: 'https://example.com/b.jpg' },
    ]);
  });

  it('has no media while no file can be shown yet', () => {
    expect(toFeedPost({ ...update, media: [] }).media).toEqual([]);
    const media: ServerUpdate['media'] = [{ id: 'm-1', kind: 'photo' }];
    expect(toFeedPost({ ...update, media }).media).toEqual([]);
  });

  it('has no horse, feeling or words when the update has none', () => {
    const plain = toFeedPost({
      ...update,
      horse: undefined,
      description: undefined,
      feeling: undefined,
    });
    expect(plain.horse).toBeUndefined();
    expect(plain.feeling).toBeUndefined();
    expect(plain.description).toBeUndefined();
  });
});

describe('postsBy', () => {
  it('keeps only the posts of one trainer account, in order', () => {
    const posts = [post('a'), post('b', ANTONIO), post('c')];
    expect(postsBy(posts, KARL.id).map((one) => one.key)).toEqual(['a', 'c']);
    expect(postsBy(posts, 'burke')).toEqual([]);
  });
});

describe('trainersToTick', () => {
  const posts = [post('a'), post('b', ANTONIO), post('c')];

  it('lists each trainer account once, A to Z', () => {
    expect(trainersToTick(posts)).toEqual([ANTONIO, KARL]);
    expect(trainersToTick([])).toEqual([]);
  });

  it('also offers a trainer whose updates are all on pages not loaded yet', () => {
    const quiet = { id: 'acct-quiet', name: 'Bilal Quiet' };
    expect(trainersToTick(posts, [quiet, KARL])).toEqual([ANTONIO, quiet, KARL]);
  });

  it('keeps each trainer photo link for the Filter sheet', () => {
    const link = 'https://c.test/k.jpg?s=1';
    const author = { id: 'a1', name: 'Karl', photoUrl: link };
    expect(trainersToTick([post('p1', author)])).toEqual([author]);
  });
});
