import { useMemo, useState } from 'react';

import { useSlowWait } from '@/hooks/use-slow-wait';
import { loadState } from '@/lib/api/load-state';
import { useRefreshUnread } from '@/lib/api/notifications-unread';
import { useTrainerAccounts } from '@/lib/api/trainer-accounts';
import { useRefreshViewers } from '@/lib/api/update-views';
import type { ServerUpdate } from '@/lib/api/updates';
import { ownTrainerId, useSession } from '@/lib/session';

import {
  EVERY_UPDATE,
  type FeedChoice,
  type FeedFilter,
  filterCount,
  filterFeed,
  filterOf,
  meetUpdates,
} from './feed-filter';
import { type FeedPost, postsBy, trainersToTick, useFeedPosts } from './feed-post';
import { useOlderUpdates } from './use-older-updates';

const NO_POSTS: readonly FeedPost[] = [];
const NO_UPDATES: readonly ServerUpdate[] = [];

/** The feed from our server and where its loading stands: shimmer, problem, content or nothing yet (decision 0064). */
function useFeedLoad() {
  const { posts, updates, waiting, ...pages } = useFeedPosts();
  const refreshViewers = useRefreshViewers();
  const refreshBell = useRefreshUnread().now;
  const slow = useSlowWait(waiting);
  return {
    ...pages,
    all: posts ?? NO_POSTS,
    updates: updates ?? NO_UPDATES,
    /** `failed` with a saved copy means the last refresh failed while the older copy is shown. */
    state: loadState({ loaded: posts !== undefined, slow, failed: pages.failed }),
    // Pulling the feed down asks again for who watched and for the bell's number too.
    reload: () => Promise.all([pages.reload(), refreshViewers(), refreshBell()]),
  };
}

/** What an owner searches and filters by. Unseen also notes what each older page brings (`meetUpdates`). */
function useFeedChoice(updates: readonly ServerUpdate[]) {
  const [saved, setFilter] = useState<FeedFilter>(EVERY_UPDATE);
  const [query, setQuery] = useState('');
  const [picking, setPicking] = useState(false);
  const filter = useMemo(() => meetUpdates(saved, updates), [saved, updates]);
  if (filter !== saved) setFilter(filter);
  return { filter, setFilter, query, setQuery, picking, setPicking };
}

/** True while a search or a choice in the sheet narrows the feed. */
const isFiltering = (filter: FeedFilter, query: string) => filterCount(filter) > 0 || query !== '';

/** The trainer accounts for the Filter sheet, A to Z. */
function useTrainersToTick(all: readonly FeedPost[]) {
  const accounts = useTrainerAccounts().trainers;
  return useMemo(() => trainersToTick(all, accounts), [all, accounts]);
}

/** The posts to show. Our server already sends a trainer only their own; the second check keeps it so (rule R3). */
function useShown(
  all: readonly FeedPost[],
  trainer: string | undefined,
  filter: FeedFilter,
  query: string,
) {
  return useMemo(
    () => (trainer ? postsBy(all, trainer) : filterFeed(all, filter, query)),
    [trainer, all, filter, query],
  );
}

/**
 * The Updates feed from our server and, for owners and the admin, its search and Filter sheet. A
 * trainer gets only their own updates and no filter (decision 0027).
 */
export function useOwnerFeed() {
  const session = useSession();
  const trainer = session ? ownTrainerId(session) : undefined;
  const { all, updates, ...load } = useFeedLoad();
  const { filter, setFilter, query, setQuery, picking, setPicking } = useFeedChoice(updates);
  const trainers = useTrainersToTick(all);
  const posts = useShown(all, trainer, filter, query);
  const filtering = !trainer && isFiltering(filter, query);
  const { backToTop, ...older } = useOlderUpdates(load, posts, filtering);

  const toFilter = (choice: FeedChoice) => filterOf(choice, filter, updates, trainers.length);
  /** Changes what is shown; with nothing chosen any more, the older pages a search went through are let go. */
  const change = (next: FeedFilter, words: string) => {
    setFilter(next);
    setQuery(words);
    if (isFiltering(next, words)) return;
    backToTop();
    void load.keepNewestPage();
  };

  return {
    ...load,
    ...older,
    trainer,
    posts,
    trainers,
    filter,
    query,
    setQuery: (words: string) => change(filter, words),
    picking,
    setPicking,
    apply: (choice: FeedChoice) => {
      change(toFilter(choice), query);
      setPicking(false);
    },
    reload: () => {
      backToTop();
      return load.reload();
    },
    /** How many of the updates loaded so far a choice in the sheet would show, for its button. */
    countFor: (choice: FeedChoice) => filterFeed(all, toFilter(choice), query).length,
    filtering,
  };
}
