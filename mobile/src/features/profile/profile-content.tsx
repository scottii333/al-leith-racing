import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, Text, View } from 'react-native';

import { size, spacing } from '@/constants/theme';
import { HorsePhoto } from '@/features/horses/horse-photo';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

import { type FeedPost, firstPhoto } from '@/features/members/sample-posts';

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
    { tab: 'posts', icon: { ios: 'square.grid.3x3', android: 'grid_on' } },
    { tab: 'horses', icon: { ios: 'figure.equestrian.sports', android: 'pets' } },
  ] as const;

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={t('profile.tabsLabel')}
      className="flex-row border-b border-hairline"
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
            className={`min-h-touch flex-1 flex-row items-center justify-center gap-xs border-b-2 ${on ? 'border-foreground' : 'border-transparent'}`}
          >
            <SymbolView name={icon} size={16} tintColor={on ? theme.foreground : theme.muted} />
            <Text className={`text-label ${on ? 'text-foreground' : 'text-muted'}`}>
              {t(`profile.${tab}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Every post as a square photo, three to a row, from edge to edge like Instagram. */
export function PostsGrid({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const { width, isTablet } = useScreenSize();
  const tile = Math.floor(((isTablet ? Math.min(width, size.form) : width) - GAP * 2) / 3);
  if (profile.posts.length === 0) return <Empty text={t('profile.noPosts')} />;

  return (
    <View
      className="flex-row flex-wrap self-center"
      style={{ gap: GAP, width: tile * 3 + GAP * 2 }}
    >
      {profile.posts.map((post) => (
        <Link key={post.key} href={`/members/post/${post.key}`} asChild>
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

/** A post's square: its first photo, or a play mark when it starts with a video. */
function PostTile({ post, tile }: { post: FeedPost; tile: number }) {
  const theme = useTheme();
  const photo = firstPhoto(post);
  const first = post.media[0];
  const startsWithVideo = first?.kind === 'video';
  // A video shows its still; a photo shows itself.
  const still =
    first?.kind === 'video' ? (first.poster ? { uri: first.poster } : undefined) : photo;
  const corner =
    post.media.length > 1
      ? ({ ios: 'square.fill.on.square.fill', android: 'collections' } as const)
      : startsWithVideo
        ? ({ ios: 'play.fill', android: 'play_arrow' } as const)
        : undefined;

  return (
    <View className="bg-tint" style={{ width: tile, height: tile }}>
      {still ? (
        <Image
          source={still}
          alt={post.horse}
          contentFit="cover"
          transition={200}
          style={{ width: tile, height: tile }}
        />
      ) : (
        <View className="flex-1 bg-hero-scrim" />
      )}
      {corner ? (
        <View pointerEvents="none" className="absolute end-0 top-0 p-xs">
          <SymbolView name={corner} size={16} tintColor={theme['hero-text']} />
        </View>
      ) : null}
    </View>
  );
}

/** The person's horses, two to a row (three on a tablet). Each opens the horse's page. */
export function HorsesGrid({ profile }: { profile: Profile }) {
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
  if (profile.horses.length === 0) return <Empty text={t('horses.empty')} />;

  return (
    <View
      className="flex-row flex-wrap gap-compact self-center"
      style={{ width: tile * columns + spacing.compact * (columns - 1) }}
    >
      {profile.horses.map((horse) => (
        <Link key={horse.key} href={`/members/horse/${horse.key}`} asChild>
          <Link.Trigger>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('horses.open', { horse: horse.name })}
              className="gap-xs active:opacity-70"
              style={{ width: tile }}
            >
              {/* Only the photo grows into the horse's page; the name stays. */}
              <Link.AppleZoom>
                <View
                  className="overflow-hidden rounded-card bg-tint"
                  style={{ width: tile, height: tile }}
                >
                  <HorsePhoto horse={horse} logoSize={tile * 0.32} />
                </View>
              </Link.AppleZoom>
              <Text className="text-label text-foreground" numberOfLines={1}>
                {horse.name}
              </Text>
            </Pressable>
          </Link.Trigger>
        </Link>
      ))}
    </View>
  );
}

function Empty({ text }: { text: string }) {
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });
  return (
    <Text className="text-body text-muted" style={{ paddingLeft, paddingRight }}>
      {text}
    </Text>
  );
}
