import type { FeedPost } from '@/features/members/feed-post';

import { visiblePost } from './visible-post';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const post: FeedPost = {
  key: 'u-1',
  createdAt: '2026-12-16T09:30:00.000Z',
  author: { id: 'acct-karl', name: 'Karl Burke' },
  horse: 'Miss Yechance',
  media: [],
  likes: { count: 0, mine: false },
  comments: 0,
};

describe('visiblePost', () => {
  it('shows an update to owners and the admin', () => {
    expect(visiblePost(post, { role: 'owner', userId: 'acct-owner' })).toBe(post);
    expect(visiblePost(post, { role: 'system_admin', userId: 'acct-admin' })).toBe(post);
  });

  it("shows a trainer their own update, never another trainer's (R3)", () => {
    expect(visiblePost(post, { role: 'trainer', userId: 'acct-karl' })).toBe(post);
    expect(visiblePost(post, { role: 'trainer', userId: 'acct-antonio' })).toBeNull();
  });

  it('shows nothing when signed out', () => {
    expect(visiblePost(post, undefined)).toBeNull();
  });

  it('passes on "not found" and "not known yet" as they are', () => {
    expect(visiblePost(null, { role: 'owner', userId: 'acct-owner' })).toBeNull();
    expect(visiblePost(undefined, { role: 'owner', userId: 'acct-owner' })).toBeUndefined();
  });
});
