import type { InfiniteData } from '@tanstack/react-query';

import type { ServerUpdate } from '@/lib/api/updates';

/** One page of the feed, newest first. */
export type FeedPage = {
  updates: ServerUpdate[];
  /** Where the page with older updates starts, or null on the last page. */
  next: string | null;
  /** When it arrived, in milliseconds, so an older page never makes the newest one look fresh. */
  at: number;
};

/** The feed as the phone holds it: the pages loaded so far. */
export type SavedFeed = InfiniteData<FeedPage>;

/** What the updates label holds: the feed, one trainer's list, one update, or null for "not found". */
export type SavedUpdates = SavedFeed | ServerUpdate[] | ServerUpdate | null | undefined;

/** Every update loaded so far, newest first, or nothing while the feed has not loaded. */
export function updatesOf(saved: SavedFeed | undefined): ServerUpdate[] | undefined {
  return saved?.pages.flatMap((page) => page.updates);
}

/** One update of the feed and when its page arrived, on whichever page it is. */
export function findInFeed(saved: SavedFeed | undefined, id: string | undefined) {
  for (const { updates, at } of saved?.pages ?? []) {
    const update = updates.find((one) => one.id === id);
    if (update) return { update, at };
  }
  return undefined;
}

/** The feed with only its newest page, so asking again starts from the top. */
export function newestPageOnly(saved: SavedFeed | undefined): SavedFeed | undefined {
  if (!saved) return saved;
  return { pages: saved.pages.slice(0, 1), pageParams: saved.pageParams.slice(0, 1) };
}

/** A saved copy with one update changed, on whichever page it is; every other update stays as it is. */
export function changeInSaved(
  saved: SavedUpdates,
  id: string,
  change: (update: ServerUpdate) => ServerUpdate,
): SavedUpdates {
  if (!saved) return saved;
  const set = (update: ServerUpdate) => (update.id === id ? change(update) : update);
  if (Array.isArray(saved)) return saved.map(set);
  if (!('pages' in saved)) return set(saved);
  const pages = saved.pages.map((page) => ({ ...page, updates: page.updates.map(set) }));
  return { ...saved, pages };
}
