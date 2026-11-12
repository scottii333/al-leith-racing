import { useMemo, useState } from 'react';

import { getAllPosts } from '@/features/post/all-posts';
import type { PickerChoice } from '@/features/trainer-filter/trainer-picker';
import { useTranslation } from '@/i18n';
import { viewerOf, watchedBy } from '@/lib/data/update-views';
import { ownTrainerKey, useSession } from '@/lib/session';

import { EVERY_UPDATE, type FeedFilter, filterFeed } from './feed-filter';
import { type FeedPost, postsBy } from './sample-posts';

/**
 * The Updates feed and, for owners and the admin, its search, chips and filter. A trainer gets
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

  const posts = useMemo(() => {
    if (trainer) return postsBy(getAllPosts(), trainer);
    // Owners search the trainer's name and the horse's name.
    const textsOf = (post: FeedPost) => [t(`team.members.${post.author.key}.name`), post.horse];
    return filterFeed(getAllPosts(), filter, query, textsOf);
    // `t` follows the language, which restarts the app when it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trainer, filter, query]);

  // Unseen takes note of what was watched when it is turned on, so a video never vanishes mid-play.
  const turnOnUnseen = () => setFilter({ ...filter, hidden: watchedBy(viewerId) });
  const apply = ({ trainers, onlyUnseen }: PickerChoice) => {
    const hidden = onlyUnseen ? (filter.hidden ?? watchedBy(viewerId)) : undefined;
    setFilter({ trainers, hidden });
    setPicking(false);
  };

  return {
    trainer,
    posts,
    filter,
    setFilter,
    query,
    setQuery,
    picking,
    setPicking,
    turnOnUnseen,
    apply,
    filtering: !trainer && (filter !== EVERY_UPDATE || query !== ''),
  };
}
