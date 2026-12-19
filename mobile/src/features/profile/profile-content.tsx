import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { EmptyBlock } from '@/components/ui/empty-block';
import { Icon } from '@/components/ui/icon';
import { size, spacing } from '@/constants/theme';
import { tileCircle } from '@/features/horses/horse-circles';
import { HorsePhoto } from '@/features/horses/horse-photo';
import { useOpenNewUpdate } from '@/features/new-post/use-open-new-update';
import { guardLinkPress } from '@/hooks/use-open-screen';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { postsUpdates, useSession } from '@/lib/session';

import type { FeedPost } from '@/features/members/feed-post';

import { NoHorses } from './no-horses';
import type { Profile } from './profile-data';

export type ProfileTab = 'posts' | 'horses';
const GAP = spacing.hair * 2;

/** Posts or Horses, as two tabs with a line under the chosen one. */
export function ProfileTabs({
  value,
  onChange,
}: {
  value: ProfileTab;
  onChange: (tab: ProfileTab) => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const tabs = [
    { tab: 'posts', icon: 'grid' },
    { tab: 'horses', icon: 'horse' },
  ] as const;

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={t('profile.tabsLabel')}
      className="flex-row border-y border-hairline"
    >
      {tabs.map(({ tab, icon }) => {
        const on = tab === value;
        return (
          <Pressable
            key={tab}
            accessibilityRole="tab"
            testID={`profile-tab-${tab}`}
            // Only the word is read out, not the icon's name.
            accessibilityLabel={t(`profile.${tab}`)}
            accessibilityState={{ selected: on }}
            onPress={() => onChange(tab)}
            className={`min-h-touch flex-1 flex-row items-center justify-center gap-xs border-b-2 active:opacity-70 ${on ? 'border-primary' : 'border-transparent'}`}
          >
            <Icon name={icon} size={16} color={on ? theme.foreground : theme.muted} />
            <Text className={`text-label ${on ? 'text-foreground' : 'text-muted'}`}>
              {t(`profile.${tab}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The side of one post square: three fill the width edge to edge (the form's width on a tablet). */
export function usePostTileSize(): number {
  const { width, isTablet } = useScreenSize();
  return Math.floor(((isTablet ? Math.min(width, size.form) : width) - GAP * 2) / 3);
}

/** "No updates yet.", with New update under it on a trainer's own page. */
export function NoPosts({ own }: { own: boolean }) {
  const { t } = useTranslation();
  const newUpdate = useOpenNewUpdate();
  const session = useSession();
  // Only a trainer posts, so an owner's own page offers no button.
  const action =
    own && session && postsUpdates(session)
      ? { label: t('members.newPost'), onPress: newUpdate }
      : undefined;
  return <EmptyBlock icon="play-circle" text={t('profile.noPosts')} action={action} />;
}

/** One row of the posts grid: up to three square photos, from edge to edge like Instagram. */
export function PostsRow({ posts, tile }: { posts: readonly FeedPost[]; tile: number }) {
  const { t } = useTranslation();
  return (
    <View
      className="flex-row self-center"
      style={{ gap: GAP, width: tile * 3 + GAP * 2, marginBottom: GAP }}
    >
      {posts.map((post) => (
        <Link key={post.key} href={`/members/post/${post.key}`} onPress={guardLinkPress} asChild>
          <Link.Trigger>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('members.post.open')}
              className="active:opacity-70"
            >
              <PostTile post={post} tile={tile} />
            </Pressable>
          </Link.Trigger>
        </Link>
      ))}
    </View>
  );
}

/** The picture of a post's square and the mark in its corner. */
function tileLook(post: FeedPost) {
  const first = post.media[0];
  const stillUri = first?.kind === 'video' ? first.poster : first?.uri;
  const corner = post.media.length > 1 ? 'photos' : first?.kind === 'video' ? 'play' : undefined;
  return { still: stillUri ? { uri: stillUri } : undefined, corner } as const;
}

/** A post's square: its first photo, or the still of its first video with a play mark, or a plain square while there is none. */
function PostTile({ post, tile }: { post: FeedPost; tile: number }) {
  const theme = useTheme();
  const { still, corner } = tileLook(post);

  return (
    <View className="bg-tint" style={{ width: tile, height: tile }}>
      {still ? (
        <Image
          source={still}
          alt={post.horse ?? ''}
          contentFit="cover"
          transition={200}
          style={{ width: tile, height: tile }}
        />
      ) : (
        <View className="flex-1 bg-hero-scrim" />
      )}
      {corner ? (
        <View pointerEvents="none" className="absolute end-0 top-0 p-xs">
          <Icon name={corner} size={16} color={theme['hero-text']} filled />
        </View>
      ) : null}
    </View>
  );
}

/** The person's horses, two to a row (three on a tablet). Each opens the horse's page. */
export function HorsesGrid({
  profile,
  onAddHorse,
}: {
  profile: Profile;
  /** Given only on a trainer's own page: the empty block then offers Add horse. */
  onAddHorse?: () => void;
}) {
  const { t } = useTranslation();
  const { width, isTablet } = useScreenSize();
  const { paddingLeft, paddingRight } = useSafePadding({
    side: isTablet ? spacing.xl : spacing.md,
  });
  const columns = isTablet ? 3 : 2;
  const area =
    (isTablet ? Math.min(width, size.form) : width - paddingLeft - paddingRight) -
    spacing.compact * (columns - 1);
  const tile = Math.floor(area / columns);
  if (profile.horses.length === 0) return <NoHorses onAdd={onAddHorse} />;

  return (
    <View
      className="flex-row flex-wrap gap-compact self-center"
      style={{ width: tile * columns + spacing.compact * (columns - 1) }}
    >
      {profile.horses.map((horse) => (
        <Link key={horse.key} href={`/members/horse/${horse.key}`} onPress={guardLinkPress} asChild>
          <Link.Trigger>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('horses.open', { horse: horse.name })}
              className="gap-hair active:opacity-70"
              style={{ width: tile }}
            >
              {/* Only the photo grows into the horse's page; the name stays. */}
              <Link.AppleZoom>
                <View
                  className="overflow-hidden rounded-xl bg-tint"
                  style={{ width: tile, height: tile }}
                >
                  <HorsePhoto horse={horse} circle={tileCircle(tile)} />
                </View>
              </Link.AppleZoom>
              <Text className="text-body font-semibold text-foreground" numberOfLines={1}>
                {horse.name}
              </Text>
            </Pressable>
          </Link.Trigger>
        </Link>
      ))}
    </View>
  );
}
