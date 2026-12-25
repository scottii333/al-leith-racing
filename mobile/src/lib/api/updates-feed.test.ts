import { InfiniteQueryObserver, QueryClient } from '@tanstack/react-query';

import type { ApiAnswer } from '@/lib/api/client';
import { likeEverywhere } from '@/lib/api/likes';
import { type SavedFeed, updatesOf } from '@/lib/api/saved-updates';
import { markSeenEverywhere } from '@/lib/api/update-views';
import { feedQuery } from '@/lib/api/updates';
import { feedPages, keepNewestPage, loadFeedPage, stopOlderPage } from '@/lib/api/updates-feed';
import { newestPageMoment } from '@/lib/api/updates-seen';

jest.mock('@/lib/api/our-api', () => ({ callApi: jest.fn() }));

const owner = { role: 'owner', userId: 'owner-1' } as const;
const { key } = feedQuery(owner);
const idOf = (n: number) => `01900000-0000-7000-8000-${String(n).padStart(12, '0')}`;
const row = (n: number) => ({
  id: idOf(n),
  createdAt: '2026-12-16T09:30:00.000Z',
  trainer: { id: idOf(9999), fullName: 'Karl Burke' },
  likeCount: 0,
  commentCount: 0,
  media: [],
});

/** A server with updates 1 to `count`, newest first, a page at a time by the id of the last one sent. */
function fakeServer(count: number) {
  const rows = Array.from({ length: count }, (_, index) => row(count - index));
  const paths: string[] = [];
  let problem: ApiAnswer | undefined;
  let gate = Promise.resolve();
  const call = async (path: string): Promise<ApiAnswer> => {
    paths.push(path);
    const query = new URLSearchParams(path.split('?')[1]);
    const after = query.get('after');
    const from = after ? rows.findIndex((one) => one.id < after) : 0;
    const size = Number(query.get('limit'));
    const items = from < 0 ? [] : rows.slice(from, from + size);
    const more = from >= 0 && rows.length > from + size;
    await gate;
    return problem ?? { ok: true, data: { items, next: more ? items.at(-1)?.id : null } };
  };
  return {
    call,
    paths,
    post: (n: number) => rows.unshift(row(n)),
    failWith: (answer: ApiAnswer | undefined) => (problem = answer),
    /** Holds every answer back until the returned function is called. */
    hold: () => {
      let open = () => {};
      gate = new Promise((resolve) => (open = resolve));
      return open;
    },
  };
}

/** The feed as the open screen follows it. */
function openFeed(count: number) {
  const server = fakeServer(count);
  // Kept until the test ends, so no clean-up timer is left running after it.
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retry: false } },
  });
  const feed = new InfiniteQueryObserver(client, feedPages(owner, server.call));
  const close = feed.subscribe(() => undefined);
  const saved = () => client.getQueryData<SavedFeed>(key);
  const numbers = () => updatesOf(saved())?.map((one) => Number(one.id.slice(-12))) ?? [];
  const one = (n: number) => updatesOf(saved())?.find((update) => update.id === idOf(n));
  return { server, client, feed, close, saved, numbers, one };
}

const countDown = (from: number, to: number) =>
  Array.from({ length: from - to + 1 }, (_, index) => from - index);

describe('loadFeedPage', () => {
  it('asks for the newest page, then for the one after an update', async () => {
    const { call, paths } = fakeServer(60);
    const first = await loadFeedPage(null, call);
    expect(first.updates).toHaveLength(50);
    expect(first.next).toBe(idOf(11));
    const second = await loadFeedPage(first.next, call);
    expect(second.updates).toHaveLength(10);
    expect(second.next).toBeNull();
    expect(paths).toEqual(['/updates?limit=50', `/updates?limit=50&after=${idOf(11)}`]);
  });
});

describe('the feed, a page at a time', () => {
  it('loads older updates under the newest ones until there are none left', async () => {
    const { feed, close, numbers } = openFeed(120);
    await feed.refetch();
    expect(numbers()).toEqual(countDown(120, 71));
    expect(feed.getCurrentResult().hasNextPage).toBe(true);
    await feed.fetchNextPage();
    await feed.fetchNextPage();
    expect(numbers()).toEqual(countDown(120, 1));
    expect(feed.getCurrentResult().hasNextPage).toBe(false);
    close();
  });

  it('shows no update twice and misses none when one is posted while the reader scrolls', async () => {
    const { server, feed, close, numbers } = openFeed(120);
    await feed.refetch();
    server.post(121);
    await feed.fetchNextPage();
    expect(numbers()).toEqual(countDown(120, 21));
    await feed.refetch();
    expect(numbers()).toEqual(countDown(121, 22));
    close();
  });

  it('keeps what is loaded when an older page fails, and a retry carries on from there', async () => {
    const { server, feed, close, numbers } = openFeed(60);
    await feed.refetch();
    server.failWith({ ok: false, problem: 'network' });
    await feed.fetchNextPage();
    expect(feed.getCurrentResult().isFetchNextPageError).toBe(true);
    expect(numbers()).toEqual(countDown(60, 11));
    server.failWith(undefined);
    await feed.fetchNextPage();
    expect(feed.getCurrentResult().isError).toBe(false);
    expect(numbers()).toEqual(countDown(60, 1));
    close();
  });
});

describe('keepNewestPage', () => {
  it('lets the older pages go, so a pull down asks once and starts from the top', async () => {
    const { server, client, feed, close, numbers } = openFeed(120);
    await feed.refetch();
    await feed.fetchNextPage();
    await keepNewestPage(client, key);
    expect(numbers()).toEqual(countDown(120, 71));
    server.paths.length = 0;
    await feed.refetch();
    expect(server.paths).toEqual(['/updates?limit=50']);
    expect(feed.getCurrentResult().hasNextPage).toBe(true);
    close();
  });

  it('leaves a feed that never loaded alone', async () => {
    const client = new QueryClient();
    await keepNewestPage(client, key);
    expect(client.getQueryData(key)).toBeUndefined();
  });
});

describe('likes and Plays while older updates load', () => {
  it('marks an update of a later page as watched and liked', async () => {
    const { client, feed, close, one } = openFeed(60);
    await feed.refetch();
    await feed.fetchNextPage();
    await markSeenEverywhere(client, key, idOf(3));
    likeEverywhere(client, key, { id: idOf(3), liked: true });
    expect(one(3)).toMatchObject({ seenByMe: true, likedByMe: true, likeCount: 1 });
    expect(one(2)).toMatchObject({ seenByMe: false, likedByMe: false, likeCount: 0 });
    close();
  });

  it('keeps a Play marked while an older page was on its way', async () => {
    const { server, client, feed, close, one, numbers } = openFeed(120);
    await feed.refetch();
    const open = server.hold();
    const older = feed.fetchNextPage();
    await markSeenEverywhere(client, key, idOf(120));
    open();
    await older;
    expect(one(120)?.seenByMe).toBe(true);
    // The stopped page is simply asked for again.
    await feed.fetchNextPage();
    expect(numbers()).toEqual(countDown(120, 21));
    expect(one(120)?.seenByMe).toBe(true);
    close();
  });

  it('never stops a refresh, only an older page', async () => {
    const { server, client, feed, close, numbers } = openFeed(60);
    await feed.refetch();
    server.post(61);
    const open = server.hold();
    const refresh = feed.refetch();
    await stopOlderPage(client, key);
    open();
    await refresh;
    expect(numbers()[0]).toBe(61);
    close();
  });
});

describe('newestPageMoment', () => {
  it('stays the same while an older page loads, arrives or fails', async () => {
    const { server, feed, close } = openFeed(120);
    await feed.refetch();
    const before = newestPageMoment(feed.getCurrentResult());
    expect(before).toMatchObject({ newest: idOf(120), fetching: false, failed: false });
    // A moment later, so a newer time would show.
    await new Promise((resolve) => setTimeout(resolve, 5));
    const open = server.hold();
    const older = feed.fetchNextPage();
    expect(newestPageMoment(feed.getCurrentResult())).toEqual(before);
    open();
    await older;
    expect(newestPageMoment(feed.getCurrentResult())).toEqual(before);
    server.failWith({ ok: false, problem: 'network' });
    await feed.fetchNextPage();
    expect(newestPageMoment(feed.getCurrentResult())).toEqual(before);
    close();
  });

  it('follows a refresh, and knows nothing before the feed has loaded', async () => {
    const { server, feed, close } = openFeed(60);
    expect(newestPageMoment(feed.getCurrentResult())).toMatchObject({
      newest: undefined,
      fetching: true,
      answeredAt: 0,
    });
    await feed.refetch({ cancelRefetch: false });
    server.failWith({ ok: false, problem: 'network' });
    await feed.refetch();
    expect(newestPageMoment(feed.getCurrentResult())).toMatchObject({ failed: true });
    close();
  });
});
