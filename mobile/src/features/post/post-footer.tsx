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
import type { FeedPost } from '@/features/members/feed-post';
import { pluralForm } from '@/features/races/race-text';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { formatNumber } from '@/lib/format-number';
import { useToggleLike } from '@/lib/api/likes';

import { usePostReactions } from './post-reactions';

const ICON = 24;

/**
 * Like with its number, then Comment, in one row. The number opens the Likes sheet; there is no Share
 * and no link out, as these are the club's internal updates.
 */
export function PostActions({ post, edge }: { post: FeedPost; edge: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const openScreen = useOpenScreen();

  return (
    // The icons sit in 44-point boxes, so the row starts a little early to line them up with the words.
    <View className="flex-row items-center" style={{ paddingHorizontal: edge - spacing.compact }}>
      <LikeButton postKey={post.key} liked={post.likes.mine} />
      <LikeCount postKey={post.key} count={post.likes.count} />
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

/** How many like the update, beside the heart; it opens the Likes sheet. Hidden until someone likes it. */
function LikeCount({ postKey, count }: { postKey: string; count: number }) {
  const { t, language } = useTranslation();
  const openScreen = useOpenScreen();
  if (count === 0) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(`members.post.likeCount.${pluralForm(count, language)}`, {
        count: formatNumber(count, language),
      })}
      accessibilityHint={t('likes.title')}
      onPress={() => openScreen(`/members/likes/${postKey}`)}
      className="-ms-xs min-h-touch justify-center pe-compact active:opacity-70"
    >
      <Text className="text-label font-semibold text-foreground">
        {formatNumber(count, language)}
      </Text>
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
