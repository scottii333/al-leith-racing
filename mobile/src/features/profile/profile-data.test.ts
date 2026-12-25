import type { FeedPost } from '@/features/members/feed-post';
import type { StableHorse } from '@/lib/data/stable-horses';

import { buildProfile, inRowsOf, postCountOf } from './profile-data';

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
const posts = [post('u-1'), post('u-2', ANTONIO), post('u-3')];
const horse = (key: string, accounts: { id: string; name: string }[]): StableHorse => ({
  key,
  name: key,
  trainers: [],
  accounts,
  details: {},
  wins: [],
});
const owner = { ...KARL, role: 'Trainer' };

describe('buildProfile', () => {
  it("shows only the account's own updates", () => {
    const profile = buildProfile(owner, posts, []);
    expect(profile.posts.map((one) => one.key)).toEqual(['u-1', 'u-3']);
  });

  it('shows the horses our server keeps for the account, a shared horse included', () => {
    const own = horse('sample-star', [KARL]);
    const shared = horse('miss-yechance', [ANTONIO, KARL]);
    const theirs = horse('vercors', [ANTONIO]);
    expect(buildProfile(owner, [], [own, shared, theirs]).horses).toEqual([own, shared]);
  });

  it('has no cover photo or Team page photo of its own (R13, decision 0063)', () => {
    const profile = buildProfile(owner, posts, []);
    expect(Object.keys(profile).sort()).toEqual(['horses', 'owner', 'posts']);
    expect(profile.owner).toEqual(owner);
  });
});

describe('postCountOf', () => {
  const many = (count: number) => Array.from({ length: count }, (_, index) => post(`u-${index}`));

  it('states the number when fewer than a full page came back', () => {
    expect(postCountOf(buildProfile(owner, many(49), []))).toEqual({ count: 49, atLeast: false });
    expect(postCountOf(buildProfile(owner, [], []))).toEqual({ count: 0, atLeast: false });
  });

  it('says "at least" for a full page, as more may be behind it (facts only)', () => {
    expect(postCountOf(buildProfile(owner, many(50), []))).toEqual({ count: 50, atLeast: true });
  });

  it('follows the list when it says whether there is more, as a trainer’s own updates do', () => {
    const profile = buildProfile(owner, many(63), []);
    expect(postCountOf(profile, false)).toEqual({ count: 63, atLeast: false });
    expect(postCountOf(profile, true)).toEqual({ count: 63, atLeast: true });
  });
});

describe('inRowsOf', () => {
  it('splits the posts into rows of three, the last row holding what is left', () => {
    expect(inRowsOf([1, 2, 3, 4, 5, 6, 7], 3)).toEqual([[1, 2, 3], [4, 5, 6], [7]]);
    expect(inRowsOf([], 3)).toEqual([]);
  });
});
