import { useMemo } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size, spacing } from '@/constants/theme';
import { useFeedPosts } from '@/features/members/feed-post';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { toStableHorses, useHorses } from '@/lib/api/horses';
import { type Loadable, loadState, type LoadState } from '@/lib/api/load-state';
import { accountIdOf } from '@/lib/api/members';
import { mayView, useSession } from '@/lib/session';

import { findAccount } from './profile-data';
import { ProfileView } from './profile-view';

type AccountProfileScreenProps = { accountKey: string | undefined; opened: boolean };

/**
 * A trainer account's profile, opened as /members/member/<account id> from an update. Their name,
 * updates and horses come from our server, which sends only what this person may see (rule R3).
 */
export function AccountProfileScreen({ accountKey, opened }: AccountProfileScreenProps) {
  const { t } = useTranslation();
  const session = useSession();
  const feed = useFeedPosts();
  const server = useHorses();
  const horses = useMemo(() => toStableHorses(server.horses), [server.horses]);
  const postLoad = useLoadable(feed.posts, feed);
  const horseLoad = useLoadable(server.horses, server);
  const id = accountIdOf(accountKey);
  const account = id ? findAccount(id, feed.posts, server.horses) : undefined;

  if (account && mayView(session, [account.id])) {
    const owner = { ...account, role: t('members.roles.trainer') };
    return (
      <ProfileView
        owner={owner}
        own={false}
        opened={opened}
        posts={feed.posts}
        postLoad={postLoad}
        horses={horses}
        horseLoad={horseLoad}
      />
    );
  }
  const both = [postLoad.state, horseLoad.state];
  if (!id || both.every((state) => state === 'ready'))
    return <ScreenPlaceholder title={t('members.tabs.account')} message={t('profile.notFound')} />;
  const state = both.find((state) => state !== 'ready') ?? 'quiet';
  const retry = () => Promise.all([feed.reload(), server.reload()]);
  return <ProfileNotLoaded state={state} onRetry={retry} />;
}

type Source = { waiting: boolean; failed: boolean; reload: () => Promise<unknown> };

/** Where one list from our server stands, for the profile's tabs (decision 0064). */
function useLoadable(data: unknown, source: Source): Loadable {
  const slow = useSlowWait(source.waiting);
  const state = loadState({ loaded: data !== undefined, slow, failed: source.failed });
  return { state, retry: source.reload };
}

/** The page before the account is known: Back, then the cover's shape, or the problem with Try again. */
function ProfileNotLoaded({ state, onRetry }: { state: LoadState; onRetry: () => unknown }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-1 gap-md bg-background px-md"
      style={{ paddingTop: insets.top + spacing.sm }}
    >
      <PageHeader
        title={t('members.tabs.account')}
        backLabel={t('profile.back')}
        fallback="/members/home"
      />
      {state === 'shimmer' ? (
        <Skeleton>
          <View className="overflow-hidden rounded-hero" style={{ height: size.heroCard }}>
            <SkeletonBlock className="h-full w-full" />
          </View>
        </Skeleton>
      ) : null}
      {state === 'problem' ? <LoadProblem title={t('profile.cantLoad')} onRetry={onRetry} /> : null}
    </View>
  );
}
