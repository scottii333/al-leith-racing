import { useMemo, useState } from 'react';

import { getAllPosts } from '@/features/post/all-posts';
import { useTranslation } from '@/i18n';
import { getTeam } from '@/lib/data/team';
import { viewerOf, watchedBy } from '@/lib/data/update-views';
import { ownTrainerKey, useSession } from '@/lib/session';

import {
  EVERY_UPDATE,
  type FeedChoice,
  type FeedFilter,
  filterCount,
  filterFeed,
  filterOf,
} from './feed-filter';
import { type FeedPost, postsBy } from './sample-posts';

/**
 * The Updates feed and, for owners and the admin, its search and Filter sheet. A trainer gets
 * only their own updates and no filter (decision 0027).
 */
export function useOwnerFeed() {
  const { t } = useTranslation();
  const session = useSession();
  const trainer = session ? ownTrainerKey(session) : undefined;
  const viewerId = viewerOf(session)?.id;
  const [filter, setFilter] = useState<FeedFilter>(EVERY_UPDATE);
  const [query, setQuery] = useState('');
  const [picking, setPicking] = useState(false);

  const shownFor = useMemo(() => {
    // Owners search the trainer's name and the horse's name.
    const textsOf = (post: FeedPost) => [t(`team.members.${post.author.key}.name`), post.horse];
    return (chosen: FeedFilter) => filterFeed(getAllPosts(), chosen, query, textsOf);
    // `t` follows the language, which restarts the app when it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);
  const posts = useMemo(
    () => (trainer ? postsBy(getAllPosts(), trainer) : shownFor(filter)),
    [trainer, shownFor, filter],
  );

  const toFilter = (choice: FeedChoice) =>
    filterOf(choice, filter, () => watchedBy(viewerId), getTeam().length);
  const apply = (choice: FeedChoice) => {
    setFilter(toFilter(choice));
    setPicking(false);
  };

  return {
    trainer,
    posts,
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
