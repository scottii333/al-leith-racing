import type { TeamKey } from '@/lib/data/team';
import { matchesQuery } from '@/lib/search-match';
import { appliedTrainers } from '@/lib/trainer-choice';

import type { FeedPost } from './sample-posts';

/**
 * What an owner chose for the Updates feed. No trainers means every trainer. `hidden` holds the
 * updates already watched when "Unseen" was turned on, so a video does not vanish while it plays.
 */
export type FeedFilter = { trainers: readonly TeamKey[]; hidden?: ReadonlySet<string> };

export const EVERY_UPDATE: FeedFilter = { trainers: [] };

/** The updates the filter and the search box let through. `textsOf` gives the words to search. */
export function filterFeed(
  posts: readonly FeedPost[],
  filter: FeedFilter,
  query: string,
  textsOf: (post: FeedPost) => readonly string[],
): FeedPost[] {
  return posts.filter(
    (post) =>
      (filter.trainers.length === 0 || filter.trainers.includes(post.author.key)) &&
      !filter.hidden?.has(post.key) &&
      matchesQuery(textsOf(post), query),
  );
}

/** How many choices are on, for the number on the filter button. */
export function filterCount(filter: FeedFilter): number {
  return filter.trainers.length + (filter.hidden ? 1 : 0);
}

/** What the Filter sheet edits: the trainers ticked and the Show choice (All or Unseen). */
export type FeedChoice = { trainers: readonly TeamKey[]; unseen: boolean };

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
  teamSize: number,
): FeedFilter {
  const trainers = appliedTrainers(choice.trainers, teamSize);
  if (!choice.unseen) return { trainers };
  return { trainers, hidden: current.hidden ?? watched() };
}
