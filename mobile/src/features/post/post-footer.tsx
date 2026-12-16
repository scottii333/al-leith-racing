import { Pressable, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Icon, type IconName } from '@/components/ui/icon';
import { spacing } from '@/constants/theme';
import type { FeedPost, PostLikes } from '@/features/members/feed-post';
import { pluralForm } from '@/features/races/race-text';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { useToggleLike } from '@/lib/api/likes';
import { useMe } from '@/lib/person';

import { likeLine } from './like-line';
import { usePersonName } from './person-avatar';
import { usePostReactions } from './post-reactions';

const ICON = 24;

/** Like and Comment. No Share and no links out: these are the club's internal updates. */
export function PostActions({ post, edge }: { post: FeedPost; edge: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const openScreen = useOpenScreen();

  return (
    // The icons sit in 44-point boxes, so the row starts a little early to line them up with the words.
    <View className="flex-row items-center" style={{ paddingHorizontal: edge - spacing.compact }}>
      <LikeButton postKey={post.key} liked={post.likes.mine} />
      <IconButton
        label={t('members.post.comment')}
        icon="chat"
        color={theme.foreground}
        onPress={() => openScreen(`/members/comments/${post.key}`)}
      />
    </View>
  );
}

/** The heart: it pops (grows, then settles) when it turns red. Reduce Motion keeps it still. */
function LikeButton({ postKey, liked }: { postKey: string; liked: boolean }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const toggleLike = useToggleLike(postKey, t('members.post.likeFailed'));
  const scale = useSharedValue(1);
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const press = () => {
    if (!liked) {
      scale.set(
        withSequence(
          withTiming(1.3, { duration: 110 }),
          withSpring(1, { damping: 8, stiffness: 300 }),
        ),
      );
    }
    toggleLike(!liked);
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={liked ? t('members.post.unlike') : t('members.post.like')}
      onPress={press}
      className="min-h-touch min-w-touch items-center justify-center active:opacity-70"
    >
      <Animated.View style={popStyle}>
        <Icon
          name="heart"
          size={ICON}
          color={liked ? theme.error : theme.foreground}
          filled={liked}
        />
      </Animated.View>
    </Pressable>
  );
}

/** "Liked by Khadija and 2 others" when the person likes the post, else "3 likes", or nothing yet. */
function useLikeLineWords(likes: PostLikes): string | undefined {
  const { t, language } = useTranslation();
  const nameOf = usePersonName();
  const line = likeLine(likes, useMe());
  if (!line) return undefined;
  if (line.kind === 'count')
    return t(`members.post.likeCount.${pluralForm(line.count, language)}`, {
      count: String(line.count),
    });
  const name = nameOf(line.me);
  if (line.others === 0) return t('members.post.likedBy', { name });
  return t(`members.post.likedByOthers.${pluralForm(line.others, language)}`, {
    name,
    count: String(line.others),
  });
}

/** The likes line under an update; it opens the Likes sheet. Hidden until someone likes it. */
export function LikedBy({ post, edge }: { post: FeedPost; edge: number }) {
  const openScreen = useOpenScreen();
  const text = useLikeLineWords(post.likes);
  if (!text) return null;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => openScreen(`/members/likes/${post.key}`)}
      className="min-h-touch justify-center active:opacity-70"
      style={{ paddingHorizontal: edge }}
    >
      <Text className="text-label text-foreground">{text}</Text>
    </Pressable>
  );
}

/** "View all 3 comments", or "Add a comment…" when there are none. Opens the comments. */
export function CommentsLink({ postKey, edge }: { postKey: string; edge: number }) {
  const { t, language } = useTranslation();
  const openScreen = useOpenScreen();
  const count = usePostReactions(postKey).comments.length;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => openScreen(`/members/comments/${postKey}`)}
      className="min-h-touch justify-center active:opacity-70"
      style={{ paddingHorizontal: edge }}
    >
      <Text className="text-label text-muted">
        {count === 0
          ? t('members.post.addComment')
          : t(`members.post.viewComments.${pluralForm(count, language)}`, { count: String(count) })}
      </Text>
    </Pressable>
  );
}

type IconButtonProps = { label: string; icon: IconName; color: string; onPress: () => void };

function IconButton({ label, icon, color, onPress }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-touch min-w-touch items-center justify-center active:opacity-70"
    >
      <Icon name={icon} size={ICON} color={color} />
    </Pressable>
  );
}
