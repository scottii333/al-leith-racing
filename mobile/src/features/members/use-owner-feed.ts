import { useMemo, useState } from 'react';

import { useSlowWait } from '@/hooks/use-slow-wait';
import { loadState } from '@/lib/api/load-state';
import { useRefreshUnread } from '@/lib/api/notifications-unread';
import { useRefreshViewers } from '@/lib/api/update-views';
import { ownTrainerId, useSession } from '@/lib/session';

import {
  EVERY_UPDATE,
  type FeedChoice,
  type FeedFilter,
  filterCount,
  filterFeed,
  filterOf,
  watchedIds,
} from './feed-filter';
import { authorsOf, type FeedPost, postsBy, useFeedPosts } from './feed-post';

const NONE: readonly FeedPost[] = [];

/** The feed from our server and where its loading stands: shimmer, problem, content or nothing yet (decision 0064). */
function useFeedLoad() {
  const server = useFeedPosts();
  const refreshViewers = useRefreshViewers();
  const refreshBell = useRefreshUnread().now;
  const slow = useSlowWait(server.waiting);
  return {
    all: server.posts ?? NONE,
    state: loadState({ loaded: server.posts !== undefined, slow, failed: server.failed }),
    /** True when the last refresh failed while an older copy is shown. */
    failed: server.failed,
    /** The updates this person already watched, from our server's `seenByMe`, for Unseen. */
    watched: () => watchedIds(server.updates ?? []),
    // Pulling the feed down asks again for who watched and for the bell's number too.
    reload: () => Promise.all([server.reload(), refreshViewers(), refreshBell()]),
  };
}

/**
 * The Updates feed from our server and, for owners and the admin, its search and Filter sheet. A
 * trainer gets only their own updates and no filter (decision 0027).
 */
export function useOwnerFeed() {
  const session = useSession();
  const trainer = session ? ownTrainerId(session) : undefined;
  const { all, watched, ...load } = useFeedLoad();
  const [filter, setFilter] = useState<FeedFilter>(EVERY_UPDATE);
  const [query, setQuery] = useState('');
  const [picking, setPicking] = useState(false);
  const trainers = useMemo(() => authorsOf(all), [all]);

  const shownFor = useMemo(
    () => (chosen: FeedFilter) => filterFeed(all, chosen, query),
    [all, query],
  );
  // Our server already sends a trainer only their own; the second check keeps it so (rule R3).
  const posts = useMemo(
    () => (trainer ? postsBy(all, trainer) : shownFor(filter)),
    [trainer, all, shownFor, filter],
  );

  const toFilter = (choice: FeedChoice) => filterOf(choice, filter, watched, trainers.length);
  const apply = (choice: FeedChoice) => {
    setFilter(toFilter(choice));
    setPicking(false);
  };

  return {
    trainer,
    posts,
    /** The trainer accounts to tick: those who posted, A to Z. */
    trainers,
    ...load,
    filter,
    query,
    setQuery,
    picking,
    setPicking,
    apply,
    /** How many updates a choice in the sheet would show, for its "Show N updates" button. */
    countFor: (choice: FeedChoice) => shownFor(toFilter(choice)).length,
    filtering: !trainer && (filterCount(filter) > 0 || query !== ''),
  };
}
