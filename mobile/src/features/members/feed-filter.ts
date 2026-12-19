import type { LoadState } from '@/lib/api/load-state';
import { matchesQuery } from '@/lib/search-match';
import { appliedTrainers } from '@/lib/trainer-choice';

import type { FeedPost } from './feed-post';

/**
 * What an owner chose for the Updates feed: trainer account ids, none meaning every trainer. `hidden` keeps the
 * updates already watched when "Unseen" was turned on, so a video does not vanish while it plays.
 */
export type FeedFilter = { trainers: readonly string[]; hidden?: ReadonlySet<string> };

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
      !filter.hidden?.has(post.key) &&
      matchesQuery([post.author.name, post.horse ?? '', post.description ?? ''], query),
  );
}

/** The updates this person has already watched, as our server says (`seenByMe`). */
export function watchedIds(
  updates: readonly { id: string; seenByMe: boolean }[],
): ReadonlySet<string> {
  return new Set(updates.filter((update) => update.seenByMe).map((update) => update.id));
}

/** How many choices are on, for the number on the filter button. */
export function filterCount(filter: FeedFilter): number {
  return filter.trainers.length + (filter.hidden ? 1 : 0);
}

/** What the Filter sheet edits: the trainers ticked and the Show choice (All or Unseen). */
export type FeedChoice = { trainers: readonly string[]; unseen: boolean };

export function choiceOf(filter: FeedFilter): FeedChoice {
  return { trainers: filter.trainers, unseen: filter.hidden !== undefined };
}

/**
 * Turns the sheet's choice into the feed filter. Turning Unseen on takes note of what was watched
 * by then (`watched`); an Unseen already on keeps its list, so a video never vanishes mid-play.
 */
export function filterOf(
  choice: FeedChoice,
  current: FeedFilter,
  watched: () => ReadonlySet<string>,
  trainerCount: number,
): FeedFilter {
  const trainers = appliedTrainers(choice.trainers, trainerCount);
  if (!choice.unseen) return { trainers };
  return { trainers, hidden: current.hidden ?? watched() };
}

/**
 * The number for the "N updates" line: the count once loaded, 0 when nothing could load (the canvas's
 * Error board says "No updates"), and nothing while loading, so it never says "0 updates" by mistake.
 */
export function countToShow(state: LoadState, count: number): number | undefined {
  if (state === 'ready') return count;
  return state === 'problem' ? 0 : undefined;
}
