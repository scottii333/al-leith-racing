import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, Text, View } from 'react-native';

import type { IconName } from '@/components/ui/arrow-icons';
import { spacing } from '@/constants/theme';
import { pluralForm } from '@/features/races/race-text';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { SAMPLE_SIGNED_IN } from '@/lib/data/community';

import { toggleLike, usePostReactions } from './post-reactions';

const ICON = 24;

/** Like and Comment. No Share and no links out: these are the club's internal updates. */
export function PostActions({ postKey, edge }: { postKey: string; edge: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const router = useRouter();
  const { likers } = usePostReactions(postKey);
  const liked = likers.includes(SAMPLE_SIGNED_IN);

  return (
    // The icons sit in 44-point boxes, so the row starts a little early to line them up with the words.
    <View className="flex-row items-center" style={{ paddingHorizontal: edge - spacing.compact }}>
      <IconButton
        label={liked ? t('members.post.unlike') : t('members.post.like')}
        icon={
          liked
            ? { ios: 'heart.fill', android: 'favorite' }
            : { ios: 'heart', android: 'favorite_border' }
        }
        color={liked ? theme.error : theme.foreground}
        onPress={() => toggleLike(postKey, SAMPLE_SIGNED_IN)}
      />
      <IconButton
        label={t('members.post.comment')}
        icon={{ ios: 'bubble.left', android: 'chat_bubble_outline' }}
        color={theme.foreground}
        onPress={() => router.push(`/members/comments/${postKey}`)}
      />
    </View>
  );
}

/** "Liked by Karl Burke and 2 others" (opens who liked it), shown once someone has liked the post. */
export function LikedBy({ postKey, edge }: { postKey: string; edge: number }) {
  const { t, language } = useTranslation();
  const router = useRouter();
  const { likers } = usePostReactions(postKey);
  const first = likers[0];
  if (!first) return null;
  const name = t(`team.members.${first}.name`);
  const others = likers.length - 1;
  const text =
    others === 0
      ? t('members.post.likedBy', { name })
      : t(`members.post.likedByOthers.${pluralForm(others, language)}`, {
          name,
          count: String(others),
        });

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/members/likes/${postKey}`)}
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
  const router = useRouter();
  const count = usePostReactions(postKey).comments.length;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/members/comments/${postKey}`)}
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
      <SymbolView name={icon} size={ICON} weight="regular" tintColor={color} />
    </Pressable>
  );
}
