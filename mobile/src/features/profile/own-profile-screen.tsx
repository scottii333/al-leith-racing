import { useMemo, useState } from 'react';

import { AddHorseSheet } from '@/features/horses/add-horse-sheet';
import { useFeedPosts } from '@/features/members/feed-post';

import { reloadTogether, usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { toStableHorses, useOwnHorses } from '@/lib/api/horses';
import { loadState } from '@/lib/api/load-state';
import { useSession } from '@/lib/session';

import { ProfileView } from './profile-view';
import { useSignedInName } from './use-signed-in-name';

/**
 * A trainer's own Account tab: their profile, made from their account, with Edit profile and Settings
 * (decision 0038). Their updates and horses come from our server; the photo comes with issue #199.
 */
export function OwnProfileScreen() {
  const { t } = useTranslation();
  const session = useSession();
  const name = useSignedInName();
  const server = useOwnHorses();
  const [adding, setAdding] = useState(false);
  const slow = useSlowWait(server.waiting);
  const horses = useMemo(() => toStableHorses(server.horses), [server.horses]);
  const state = loadState({ loaded: server.horses !== undefined, slow, failed: server.failed });
  // Our server sends a trainer only their own updates (rule R3), so the feed is their posts.
  const feed = useFeedPosts();
  const postsSlow = useSlowWait(feed.waiting);
  const postState = loadState({
    loaded: feed.posts !== undefined,
    slow: postsSlow,
    failed: feed.failed,
  });
  // Failing with an older copy on screen shows the short note; with none, the tab says so itself.
  const pull = usePullRefresh(
    reloadTogether([server.reload, feed.reload]),
    (server.failed && state === 'ready') || (feed.failed && postState === 'ready'),
  );
  if (!session) return null;
  const owner = {
    id: session.userId,
    name,
    role: t(`members.roles.${session.role}`),
    photoUrl: session.photoUrl,
  };
  return (
    <>
      <ProfileView
        owner={owner}
        own
        opened={false}
        horses={horses}
        horseLoad={{ state, retry: server.reload }}
        posts={feed.posts}
        postLoad={{ state: postState, retry: feed.reload }}
        morePosts={feed.hasMore}
        pull={pull}
        onAddHorse={() => setAdding(true)}
      />
      {/* The same sheet as the Horses tab's, so a trainer with no horse adds one without leaving Account. */}
      <AddHorseSheet visible={adding} horses={horses} onClose={() => setAdding(false)} />
    </>
  );
}
