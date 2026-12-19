import { useMemo } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size, spacing } from '@/constants/theme';
import { useTrainerList } from '@/hooks/use-trainer-list';
import { useTrainerPosts } from '@/features/members/feed-post';
import { reloadTogether, usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { toStableHorses, useHorses } from '@/lib/api/horses';
import { type Loadable, loadState, type LoadState } from '@/lib/api/load-state';
import type { TrainerAccount } from '@/lib/api/trainer-accounts';
import { useSession } from '@/lib/session';

import { accountProfileChoice } from './account-profile-view';
import { ProfileView } from './profile-view';
import { useSignedInName } from './use-signed-in-name';

type ProfileScreenProps = {
  personKey: string | undefined;
  /** True when opened on top of another page (Trainers, an update), so it needs Back. */
  opened?: boolean;
};

/**
 * A trainer account's profile, opened as /members/member/<account id>, like Instagram: the Al Leith
 * background, photo or logo, name and role (no bio, decision 0027), then Updates and Horses.
 */
export function ProfileScreen({ personKey, opened = false }: ProfileScreenProps) {
  const { t } = useTranslation();
  const list = useTrainerList();
  const choice = accountProfileChoice({
    key: personKey,
    session: useSession(),
    ownName: useSignedInName(),
    trainers: list.trainers,
    trainerState: list.state,
  });

  if (choice.show === 'profile')
    return <TrainerProfile account={choice.account} opened={opened} reloadAccount={list.reload} />;
  if (choice.show === 'not-found')
    return (
      <ScreenPlaceholder
        title={t('members.tabs.account')}
        message={t('profile.notFound')}
        icon="user"
        back={{ label: t('profile.back'), fallback: '/members/home' }}
      />
    );
  return <ProfileNotLoaded state={choice.show} onRetry={list.reload} />;
}

type TrainerProfileProps = {
  account: TrainerAccount;
  opened: boolean;
  /** Asks our server again for the trainer accounts, so a new name or photo shows. */
  reloadAccount: () => Promise<unknown>;
};

/** The profile once the account is known: their updates and horses from our server (rule R3). */
function TrainerProfile({ account, opened, reloadAccount }: TrainerProfileProps) {
  const { t } = useTranslation();
  const updates = useTrainerPosts(account.id);
  const server = useHorses();
  const horses = useMemo(() => toStableHorses(server.horses), [server.horses]);
  const postLoad = useLoadable(updates.posts, updates);
  const horseLoad = useLoadable(server.horses, server);
  // Failing with an older copy on screen shows the short note; with none, the tab says so itself.
  const pull = usePullRefresh(
    reloadTogether([updates.reload, server.reload, reloadAccount]),
    (updates.failed && postLoad.state === 'ready') ||
      (server.failed && horseLoad.state === 'ready'),
  );
  return (
    <ProfileView
      owner={{ ...account, role: t('members.roles.trainer') }}
      own={false}
      opened={opened}
      posts={updates.posts}
      postLoad={postLoad}
      horses={horses}
      horseLoad={horseLoad}
      pull={pull}
    />
  );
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
