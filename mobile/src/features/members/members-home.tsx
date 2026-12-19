import { useState } from 'react';
import { type FlatList, type ListViewToken, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabPageScroll } from '@/components/navigation/tab-bar-shrink';
import { EmptyBlock } from '@/components/ui/empty-block';
import { LoadProblem } from '@/components/ui/load-problem';
import { Logo } from '@/components/ui/logo';
import { size, spacing } from '@/constants/theme';
import { CommunityRow } from '@/features/community/community-row';
import { useOpenNewUpdate } from '@/features/new-post/use-open-new-update';
import { NotificationBell } from '@/features/notifications/notification-bell';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';

import type { FeedPost } from './feed-post';
import { PostCard } from './post-card';
import { PostCardPlaceholders } from './post-card-placeholder';
import { UpdatesFilterBar, UpdatesFilterSheet } from './updates-filter';
import { useMarkUpdatesSeen } from './use-mark-updates-seen';
import { useOwnerFeed } from './use-owner-feed';

// Only the first posts rise in; later ones are already on screen when scrolled to.
const RISING_POSTS = 2;
const RISE_STEP_MS = 70;

/** The gentle "rise in" for the n-th part of Home. Reanimated skips it when Reduce Motion is on. */
function rise(order: number) {
  return FadeInDown.delay(order * RISE_STEP_MS).duration(360);
}
const LOGO = 32;
// The feed stops growing on a tablet, so a photo never stretches across a wide screen.
const FEED_MAX = size.form;
// A post counts as on screen while a fifth of it shows; below that its video pauses.
const ON_SCREEN_PERCENT = 20;

/**
 * Which posts are on screen, so a video scrolled out of view stops playing instead of looping
 * with sound. The list does not allow these settings to change, so they are made once.
 */
function useOnScreenPosts() {
  const [onScreen, setOnScreen] = useState<ReadonlySet<string>>(new Set());
  const [pairs] = useState(() => [
    {
      viewabilityConfig: { itemVisiblePercentThreshold: ON_SCREEN_PERCENT },
      onViewableItemsChanged: ({ viewableItems }: { viewableItems: ListViewToken[] }) =>
        setOnScreen(new Set(viewableItems.map((item) => item.key))),
    },
  ]);
  return { onScreen, viewabilityConfigCallbackPairs: pairs };
}

/**
 * The Updates tab: a trainer sees only their own updates (decision 0027). Owners and the admin see
 * every trainer's updates and the Trainers row.
 */
export function MembersHome() {
  const insets = useSafeAreaInsets();
  const { ref: scrollRef, onScroll } = useTabPageScroll<FlatList<FeedPost>>();
  const { width } = useScreenSize();
  const feedWidth = Math.min(width, FEED_MAX);
  const { paddingLeft } = useSafePadding({ side: spacing.md });
  const feed = useOwnerFeed();
  const { trainer } = feed;
  useMarkUpdatesSeen();
  const { onScreen, viewabilityConfigCallbackPairs } = useOnScreenPosts();
  const pull = usePullToRefresh(feed.reload);
  // The tab bar floats over the page on newer iPhones, so leave room for it at the very end.
  const paddingBottom = insets.bottom + size.tabBar + spacing.xl;

  return (
    <>
      <Animated.FlatList
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        className="bg-background"
        data={feed.posts}
        keyExtractor={(post) => post.key}
        extraData={onScreen}
        viewabilityConfigCallbackPairs={viewabilityConfigCallbackPairs}
        renderItem={({ item, index }) => (
          <Animated.View
            entering={index < RISING_POSTS ? rise(2 + index) : undefined}
            className="self-center"
            style={{ width: feedWidth }}
          >
            <PostCard
              post={item}
              openHref={`/members/post/${item.key}`}
              width={feedWidth}
              photoHeight={Math.round(feedWidth * 0.92)}
              edge={paddingLeft}
              onScreen={onScreen.has(item.key)}
            />
          </Animated.View>
        )}
        ItemSeparatorComponent={PostGap}
        ListEmptyComponent={<FeedEmpty feed={feed} width={feedWidth} edge={paddingLeft} />}
        refreshing={pull.refreshing}
        onRefresh={feed.state === 'ready' ? pull.refresh : undefined}
        ListHeaderComponent={<UpdatesHeader feed={feed} width={feedWidth} edge={paddingLeft} />}
        contentInsetAdjustmentBehavior="never"
        // `flexGrow` lets the empty block fill the free space and sit in its middle.
        contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + spacing.sm, paddingBottom }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />
      {trainer ? null : <UpdatesFilterSheet feed={feed} />}
    </>
  );
}

/** Pulling the feed down asks our server again; the system's spinner shows until the answer comes. */
function usePullToRefresh(reload: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => {
    setRefreshing(true);
    void reload().finally(() => setRefreshing(false));
  };
  return { refreshing, refresh };
}

type Feed = ReturnType<typeof useOwnerFeed>;

/** What stands in for an empty feed: shapes while it loads, the problem, or the "no updates" block. */
function FeedEmpty({ feed, width, edge }: { feed: Feed; width: number; edge: number }) {
  const { t } = useTranslation();
  const newUpdate = useOpenNewUpdate();
  if (feed.state === 'shimmer') return <PostCardPlaceholders width={width} edge={edge} />;
  if (feed.state === 'quiet') return null;
  if (feed.state === 'problem') {
    return (
      <View className="self-center" style={{ width, paddingHorizontal: edge }}>
        <LoadProblem title={t('members.feed.cantLoad')} onRetry={feed.reload} />
      </View>
    );
  }
  if (feed.filtering) return <EmptyBlock icon="search" text={t('members.feed.empty')} />;
  // Only a trainer posts, so only a trainer is offered the button.
  const action = feed.trainer
    ? { label: t('members.newPost'), onPress: newUpdate, testID: 'feed-new-update-empty' }
    : undefined;
  return <EmptyBlock icon="play-circle" text={t('profile.noPosts')} action={action} />;
}

type UpdatesHeaderProps = { feed: Feed; width: number; edge: number };

/** The header, then for owners the search and filter, and the Trainers row (hidden while filtering). */
function UpdatesHeader({ feed, width, edge }: UpdatesHeaderProps) {
  const { t } = useTranslation();
  return (
    <View className="gap-lg self-center pb-lg" style={{ width }}>
      {/* The parts rise in one after another when Home opens. */}
      <Animated.View entering={rise(0)}>
        <MembersHeader edge={edge} />
      </Animated.View>
      {/* A trainer sees only their own things, so not the other trainers or the filter. */}
      {feed.trainer ? null : (
        <>
          <Animated.View entering={rise(1)}>
            <UpdatesFilterBar feed={feed} edge={edge} />
          </Animated.View>
          {feed.filtering ? null : (
            <Animated.View entering={rise(2)}>
              <CommunityRow edge={edge} />
            </Animated.View>
          )}
        </>
      )}
      {feed.state === 'ready' && feed.failed ? (
        <Text className="text-caption text-muted" style={{ paddingHorizontal: edge }}>
          {t('loadProblem.savedNote')}
        </Text>
      ) : null}
    </View>
  );
}

function PostGap() {
  return <View style={{ height: spacing.lg }} />;
}

/** The stable's logo and name, with Notifications. Trainers post with the + in the menu. */
function MembersHeader({ edge }: { edge: number }) {
  const { t } = useTranslation();
  return (
    <View className="min-h-touch flex-row items-center gap-sm" style={{ paddingHorizontal: edge }}>
      <View className="rounded-sm bg-hero-logo-tile p-hair">
        <Logo size={LOGO} alt={t('welcome.logoAlt')} />
      </View>
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
        className="flex-1 font-display text-section text-foreground"
      >
        {t('home.title')}
      </Text>
      <NotificationBell />
    </View>
  );
}
