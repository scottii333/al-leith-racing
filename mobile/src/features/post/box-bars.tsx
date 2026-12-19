import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { Comment } from '@/lib/api/comments';

import { usePersonName } from './person-avatar';

/** "Editing your comment" with a Cancel, above the box while the words of a comment are being changed. */
export function EditingBar({ onCancel }: { onCancel: () => void }) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-center justify-between pb-compact">
      <Text className="text-caption text-muted">{t('comments.editing')}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('comments.cancel')}
        onPress={onCancel}
        className="min-h-touch justify-center active:opacity-70"
      >
        <Text className="text-label text-primary">{t('comments.cancel')}</Text>
      </Pressable>
    </View>
  );
}

/** "Replying to Khadija" with a close X, above the box while a reply is being written. */
export function ReplyingBar({ to, onCancel }: { to: Comment; onCancel: () => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const nameOf = usePersonName();
  return (
    <View className="-mx-md mb-compact flex-row items-center justify-between bg-tint ps-md">
      <Text className="text-caption text-muted">
        {t('comments.replyingTo', { name: nameOf(to.author) })}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('comments.cancelReply')}
        onPress={onCancel}
        className="min-h-touch min-w-touch items-center justify-center active:opacity-70"
      >
        <Icon name="close" size={14} color={theme.muted} />
      </Pressable>
    </View>
  );
}
