import type { LoadState } from '@/lib/api/load-state';
import { matchesQuery } from '@/lib/search-match';
import { appliedTrainers } from '@/lib/trainer-choice';

import type { FeedPost } from './feed-post';

/** The updates met while Unseen is on, and whether each was already watched when it was met. */
type MetUpdates = ReadonlyMap<string, boolean>;

/** The part of a server update that Unseen needs. */
type Watchable = { id: string; seenByMe: boolean };

/**
 * What an owner chose for the Updates feed: trainer account ids, none meaning every trainer. `met` is there
 * while "Unseen" is on; it hides only what was watched before, so a video does not vanish while it plays.
 */
export type FeedFilter = { trainers: readonly string[]; met?: MetUpdates };

export const EVERY_UPDATE: FeedFilter = { trainers: [] };

/** The updates the filter and the search box let through. The search looks at the trainer's and the horse's names. */
export function filterFeed(
  posts: readonly FeedPost[],
  filter: FeedFilter,
  query: string,
): FeedPost[] {
  return posts.filter(
    (post) =>
      (filter.trainers.length === 0 || filter.trainers.includes(post.author.id)) &&
      !filter.met?.get(post.key) &&
      matchesQuery([post.author.name, post.horse ?? ''], query),
  );
}

/**
 * The filter with the updates loaded since then noted too, for Unseen: an older page brings its own watched
 * ones. The same filter comes back when there is nothing new to note.
 */
export function meetUpdates(filter: FeedFilter, updates: readonly Watchable[]): FeedFilter {
  const { met } = filter;
  if (!met) return filter;
  const fresh = updates.filter((update) => !met.has(update.id));
  if (fresh.length === 0) return filter;
  const noted = fresh.map((update) => [update.id, update.seenByMe] as const);
  return { ...filter, met: new Map([...met, ...noted]) };
}

/** How many choices are on, for the number on the filter button. */
export function filterCount(filter: FeedFilter): number {
  return filter.trainers.length + (filter.met ? 1 : 0);
}

/** What the Filter sheet edits: the trainers ticked and the Show choice (All or Unseen). */
export type FeedChoice = { trainers: readonly string[]; unseen: boolean };

export function choiceOf(filter: FeedFilter): FeedChoice {
  return { trainers: filter.trainers, unseen: filter.met !== undefined };
}

/**
 * Turns the sheet's choice into the feed filter. Turning Unseen on takes note of the updates loaded by
 * then; an Unseen already on keeps its notes, so a video never vanishes mid-play.
 */
export function filterOf(
  choice: FeedChoice,
  current: FeedFilter,
  updates: readonly Watchable[],
  trainerCount: number,
): FeedFilter {
  const trainers = appliedTrainers(choice.trainers, trainerCount);
  if (!choice.unseen) return { trainers };
  return meetUpdates({ trainers, met: current.met ?? new Map() }, updates);
}

/**
 * The number for the "N updates" line: the count once loaded, 0 when nothing could load (the canvas's
 * Error board says "No updates"), and nothing while loading or while older updates may still match, so it
 * never says "0 updates" by mistake.
 */
export function countToShow(state: LoadState, count: number, more = false): number | undefined {
  if (state === 'ready') return count === 0 && more ? undefined : count;
  return state === 'problem' ? 0 : undefined;
}
