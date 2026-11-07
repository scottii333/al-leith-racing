import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import type { IconName } from '@/components/ui/arrow-icons';
import { GlassChip } from '@/components/ui/glass-chip';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTheme } from '@/hooks/use-theme';
import { spacing } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import { formatDate } from '@/lib/format-date';

import { type FeedPost, photoIndex } from './sample-posts';

const AVATAR = 36;
const ICON = 24;

type PostCardProps = { post: FeedPost; width: number; photoHeight: number; edge: number };

/** One post: who posted it, the photo (or photos) from edge to edge, the actions and the words. */
export function PostCard({ post, width, photoHeight, edge }: PostCardProps) {
  const { t, language } = useTranslation();
  const { author, win } = post;
  const meta = `${t(`team.members.${author.key}.role`)} · ${formatDate(win.isoDate, language)}`;

  return (
    <View className="gap-sm">
      {/* Tapping who posted opens their profile. */}
      <Link href={`/members/member/${author.key}`} asChild>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('community.open', { name: t(`team.members.${author.key}.name`) })}
          className="flex-row items-center gap-compact active:opacity-70"
          style={{ paddingHorizontal: edge }}
        >
          <TrainerPhoto member={author} size={AVATAR} corner={AVATAR / 2} />
          <View className="flex-1">
            <Text className="text-label font-semibold text-foreground" numberOfLines={1}>
              {t(`team.members.${author.key}.name`)}
            </Text>
            <Text className="text-caption text-muted" numberOfLines={1}>
              {meta}
            </Text>
          </View>
        </Pressable>
      </Link>

      <PostMedia post={post} width={width} height={photoHeight} />
      <PostActions post={post} edge={edge} />

      <Text className="text-body text-foreground" style={{ paddingHorizontal: edge }}>
        <Text className="font-semibold">{win.horse}</Text>
        {` ${t('members.post.wins', {
          race: t(`wins.${win.key}.race`),
          venue: t(`wins.${win.key}.venue`),
        })}`}
      </Text>
    </View>
  );
}

/** The photo, or a sideways strip of photos with "1/2" and dots. The win's label sits on it. */
function PostMedia({ post, width, height }: { post: FeedPost; width: number; height: number }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const { win, media } = post;
  const badge = win.grade
    ? t('members.post.wonGrade', { grade: t(`report.grades.${win.grade}`) })
    : t('members.post.won');
  const several = media.length > 1;

  return (
    <View>
      <View style={{ width, height }}>
        <FlatList
          data={media}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(_, position) => String(position)}
          onMomentumScrollEnd={(event) =>
            setIndex(photoIndex(event.nativeEvent.contentOffset.x, width, media.length))
          }
          renderItem={({ item }) => (
            <Image
              source={item}
              alt={t(`wins.${win.key}.alt`)}
              contentFit="cover"
              transition={200}
              style={{ width, height }}
            />
          )}
        />
        <View pointerEvents="none" className="absolute bottom-0 start-0 p-compact">
          <View className="rounded-full bg-primary px-compact py-xs">
            <Text className="text-caption font-semibold text-on-primary">{badge}</Text>
          </View>
        </View>
        {several ? (
          <View pointerEvents="none" className="absolute end-0 top-0 p-compact">
            <GlassChip
              label={t('members.post.photoCount', {
                index: String(index + 1),
                total: String(media.length),
              })}
            />
          </View>
        ) : null}
      </View>
      {several ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="flex-row justify-center gap-xs pt-sm"
        >
          {media.map((_, position) => (
            <View
              key={String(position)}
              className={`h-xs w-xs rounded-full ${position === index ? 'bg-primary' : 'bg-hairline'}`}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** Like and Comment. No Share and no links out: these are the club's internal updates. */
function PostActions({ post, edge }: { post: FeedPost; edge: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  // Kept on this phone only until likes are saved on our server.
  const [liked, setLiked] = useState(false);

  return (
    <View
      className="flex-row items-center" // The icons sit in 44-point boxes, so the row starts a little early to line the icons up with the words.
      style={{ paddingHorizontal: edge - spacing.compact }}
    >
      <IconButton
        label={liked ? t('members.post.unlike') : t('members.post.like')}
        icon={
          liked
            ? { ios: 'heart.fill', android: 'favorite' }
            : { ios: 'heart', android: 'favorite_border' }
        }
        color={liked ? theme.error : theme.foreground}
        onPress={() => setLiked((value) => !value)}
      />
      {/* Looks only for now: comments need our server. */}
      <IconButton
        label={t('members.post.comment')}
        icon={{ ios: 'bubble.left', android: 'chat_bubble_outline' }}
        color={theme.foreground}
      />
    </View>
  );
}

type IconButtonProps = {
  label: string;
  icon: IconName;
  color: string;
  onPress?: () => void;
};

function IconButton({ label, icon, color, onPress }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-touch min-w-touch items-center justify-center active:opacity-70"
    >
      <SymbolView name={icon} size={ICON} weight="regular" tintColor={color} />
    </Pressable>
  );
}
