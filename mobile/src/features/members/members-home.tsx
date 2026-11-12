import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassPill } from '@/components/ui/glass-pill';
import { Logo } from '@/components/ui/logo';
import { radius, size, spacing } from '@/constants/theme';
import { CommunityRow } from '@/features/community/community-row';
import { FADE_AT_BOTTOM } from '@/features/home/photo-fade';
import { TrainerPicker } from '@/features/trainer-filter/trainer-picker';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { getLatestWins } from '@/lib/data/wins';

import { OwnerFeedControls } from './owner-feed-controls';
import { PostCard } from './post-card';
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

/**
 * The Updates tab. A trainer sees only their own updates, with New update (decision 0027). Owners
 * and the admin see every trainer's updates and the Trainers row (the approved owner view).
 */
export function MembersHome() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useScreenSize();
  const feedWidth = Math.min(width, FEED_MAX);
  const { paddingLeft } = useSafePadding({ side: spacing.md });
  const feed = useOwnerFeed();
  const { trainer, filtering } = feed;
  // The tab bar floats over the page on newer iPhones, so leave room for it at the very end.
  const paddingBottom = insets.bottom + size.tabBar + spacing.xl;

  return (
    <>
      <FlatList
        className="bg-background"
        data={feed.posts}
        keyExtractor={(post) => post.key}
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
            />
          </Animated.View>
        )}
        ItemSeparatorComponent={PostGap}
        ListEmptyComponent={
          <View
            className="self-center"
            style={{ width: feedWidth, paddingHorizontal: paddingLeft }}
          >
            {filtering ? (
              <Text className="text-body text-muted">{t('members.feed.empty')}</Text>
            ) : (
              <PhotoNote text={t('members.noUpdates')} />
            )}
          </View>
        }
        ListHeaderComponent={<UpdatesHeader feed={feed} width={feedWidth} edge={paddingLeft} />}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingTop: insets.top + spacing.sm, paddingBottom }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      />
      {trainer ? null : (
        <TrainerPicker
          visible={feed.picking}
          mode="many"
          chosen={feed.filter.trainers}
          onlyUnseen={feed.filter.hidden !== undefined}
          onClose={() => feed.setPicking(false)}
          onApply={feed.apply}
        />
      )}
    </>
  );
}

type UpdatesHeaderProps = { feed: ReturnType<typeof useOwnerFeed>; width: number; edge: number };

/** The header, then for owners the search, chips and the Trainers row (hidden while filtering). */
function UpdatesHeader({ feed, width, edge }: UpdatesHeaderProps) {
  return (
    <View className="gap-lg self-center pb-lg" style={{ width }}>
      {/* The parts rise in one after another when Home opens. */}
      <Animated.View entering={rise(0)}>
        <MembersHeader edge={edge} canPost={feed.trainer !== undefined} />
      </Animated.View>
      {/* A trainer sees only their own things, so not the other trainers or the filter. */}
      {feed.trainer ? null : (
        <>
          <Animated.View entering={rise(1)}>
            <OwnerFeedControls
              query={feed.query}
              onQuery={feed.setQuery}
              filter={feed.filter}
              onFilter={feed.setFilter}
              onUnseen={feed.turnOnUnseen}
              onOpenFilter={() => feed.setPicking(true)}
              edge={edge}
            />
          </Animated.View>
          {feed.filtering ? null : (
            <Animated.View entering={rise(2)}>
              <CommunityRow edge={edge} />
            </Animated.View>
          )}
        </>
      )}
    </View>
  );
}

function PostGap() {
  return <View style={{ height: spacing.lg }} />;
}

/** The stable's logo and name, with New update (trainers only) and Notifications. */
function MembersHeader({ edge, canPost }: { edge: number; canPost: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <View className="min-h-touch flex-row items-center gap-sm" style={{ paddingHorizontal: edge }}>
      <View className="rounded-sm bg-hero-logo-tile p-hair">
        <Logo size={LOGO} alt={t('welcome.logoAlt')} />
      </View>
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        className="flex-1 font-display text-section text-foreground"
      >
        {t('home.title')}
      </Text>
      {canPost ? (
        <GlassPill
          label={t('members.newPost')}
          icon={{ ios: 'plus', android: 'add' }}
          onPress={() => router.push('/members/new-post')}
        />
      ) : null}
      <GlassPill
        label={t('members.notifications')}
        icon={{ ios: 'bell', android: 'notifications' }}
        onPress={() => router.push('/members/notifications')}
      />
    </View>
  );
}

/** A short note over the latest win's photo, so an empty place is never a bare line of text. */
function PhotoNote({ text }: { text: string }) {
  const { t } = useTranslation();
  const latest = getLatestWins(1)[0];
  return (
    <View
      className="justify-end overflow-hidden bg-tint p-md"
      style={{ minHeight: size.thumbLarge * 1.75, borderRadius: radius.card }}
    >
      {latest ? (
        <Image
          source={latest.newsPhoto ?? latest.photo}
          alt={t(`wins.${latest.key}.alt`)}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { experimental_backgroundImage: FADE_AT_BOTTOM }]}
      />
      <Text className="text-body text-hero-text">{text}</Text>
    </View>
  );
}
