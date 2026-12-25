import {
  changeInSaved,
  findInFeed,
  newestPageOnly,
  type SavedFeed,
  updatesOf,
} from '@/lib/api/saved-updates';
import type { ServerUpdate } from '@/lib/api/updates';

const update = (id: string, likeCount = 0): ServerUpdate => ({
  id,
  createdAt: '2026-12-16T09:30:00.000Z',
  trainer: { id: 'acct-karl', name: 'Karl Burke' },
  likeCount,
  commentCount: 0,
  likedByMe: false,
  seenByMe: false,
  media: [],
});
const feed: SavedFeed = {
  pages: [
    { updates: [update('u-4'), update('u-3')], next: 'u-3', at: 200 },
    { updates: [update('u-2'), update('u-1')], next: null, at: 100 },
  ],
  pageParams: [null, 'u-3'],
};
const liked = (one: ServerUpdate) => ({ ...one, likeCount: 7 });

describe('updatesOf', () => {
  it('gives every page’s updates in order, or nothing while the feed has not loaded', () => {
    expect(updatesOf(feed)?.map((one) => one.id)).toEqual(['u-4', 'u-3', 'u-2', 'u-1']);
    expect(updatesOf(undefined)).toBeUndefined();
  });
});

describe('findInFeed', () => {
  it('finds an update on a later page, with the time that page arrived', () => {
    expect(findInFeed(feed, 'u-1')).toEqual({ update: update('u-1'), at: 100 });
    expect(findInFeed(feed, 'u-4')?.at).toBe(200);
  });

  it('finds nothing for an update the feed does not hold, no id or no feed', () => {
    expect(findInFeed(feed, 'u-9')).toBeUndefined();
    expect(findInFeed(feed, undefined)).toBeUndefined();
    expect(findInFeed(undefined, 'u-1')).toBeUndefined();
  });
});

describe('newestPageOnly', () => {
  it('keeps the newest page and what it was asked with', () => {
    expect(newestPageOnly(feed)).toEqual({ pages: feed.pages.slice(0, 1), pageParams: [null] });
    expect(newestPageOnly(undefined)).toBeUndefined();
  });
});

describe('changeInSaved', () => {
  it('changes one update on a later page and leaves the rest of the feed as it is', () => {
    const changed = changeInSaved(feed, 'u-1', liked) as SavedFeed;
    expect(updatesOf(changed)?.map((one) => one.likeCount)).toEqual([0, 0, 0, 7]);
    expect(changed.pageParams).toEqual(feed.pageParams);
    expect(changed.pages.map(({ next, at }) => [next, at])).toEqual([
      ['u-3', 200],
      [null, 100],
    ]);
  });

  it('changes it in a trainer’s list and on its own, and leaves "not found" and nothing alone', () => {
    expect(changeInSaved([update('u-1'), update('u-2')], 'u-1', liked)).toEqual([
      update('u-1', 7),
      update('u-2'),
    ]);
    expect(changeInSaved(update('u-1'), 'u-1', liked)).toEqual(update('u-1', 7));
    expect(changeInSaved(update('u-2'), 'u-1', liked)).toEqual(update('u-2'));
    expect(changeInSaved(null, 'u-1', liked)).toBeNull();
    expect(changeInSaved(undefined, 'u-1', liked)).toBeUndefined();
  });
});
