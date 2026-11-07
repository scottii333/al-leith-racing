import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassPill } from '@/components/ui/glass-pill';
import { Logo } from '@/components/ui/logo';
import { radius, size, spacing } from '@/constants/theme';
import { CommunityRow } from '@/features/community/community-row';
import { FADE_AT_BOTTOM } from '@/features/home/photo-fade';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { getMember } from '@/lib/data/team';
import { getAllWins, getLatestWins } from '@/lib/data/wins';

import { PostCard } from './post-card';
import { buildSamplePosts } from './sample-posts';

const POST_COUNT = 6;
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

/** Home for signed-in members: the header, the Community, the club's next race, then the feed. */
export function MembersHome() {
  const insets = useSafeAreaInsets();
  const { width } = useScreenSize();
  const feedWidth = Math.min(width, FEED_MAX);
  const { paddingLeft } = useSafePadding({ side: spacing.md });
  const posts = useMemo(() => buildSamplePosts(getAllWins(), getMember, POST_COUNT), []);
  // The tab bar floats over the page on newer iPhones, so leave room for it at the very end.
  const paddingBottom = insets.bottom + size.tabBar + spacing.xl;

  return (
    <FlatList
      className="bg-background"
      data={posts}
      keyExtractor={(post) => post.key}
      renderItem={({ item, index }) => (
        <Animated.View
          entering={index < RISING_POSTS ? rise(3 + index) : undefined}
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
      ListHeaderComponent={
        <View className="gap-lg self-center pb-lg" style={{ width: feedWidth }}>
          {/* The parts rise in one after another when Home opens. */}
          <Animated.View entering={rise(0)}>
            <MembersHeader edge={paddingLeft} />
          </Animated.View>
          <Animated.View entering={rise(1)}>
            <CommunityRow edge={paddingLeft} />
          </Animated.View>
          <Animated.View entering={rise(2)} style={{ paddingHorizontal: paddingLeft }}>
            <NextRaceCard />
          </Animated.View>
        </View>
      }
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ paddingTop: insets.top + spacing.sm, paddingBottom }}
    />
  );
}

function PostGap() {
  return <View style={{ height: spacing.lg }} />;
}

/** The stable's logo and name, with New post and Notifications. */
function MembersHeader({ edge }: { edge: number }) {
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
      <GlassPill
        label={t('members.newPost')}
        icon={{ ios: 'plus', android: 'add' }}
        onPress={() => router.push('/members/new-post')}
      />
      <GlassPill
        label={t('members.notifications')}
        icon={{ ios: 'bell', android: 'notifications' }}
        onPress={() => router.push('/members/notifications')}
      />
    </View>
  );
}

/**
 * The club's next race, the same for every member. Races are added by the system admin;
 * until there is one, the card says so over the latest win's photo instead of inventing one.
 */
function NextRaceCard() {
  const { t } = useTranslation();
  const latest = getLatestWins(1)[0];

  return (
    <View className="gap-sm">
      <Text className="text-eyebrow uppercase tracking-widest text-muted">
        {t('members.nextRace')}
      </Text>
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
        <Text className="text-body text-hero-text">{t('members.nextRaceEmpty')}</Text>
      </View>
    </View>
  );
}
