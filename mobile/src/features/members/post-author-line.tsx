import { Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { FEELING_LOOK } from '@/features/new-post/feeling-look';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { Feeling } from '@/lib/data/update-feelings';

/** The name in a card's header, followed by "is feeling" and the feeling's drawing and word when there is one; the feeling moves to a second line before the name is ever cut. */
export function PostAuthorLine({ name, feeling }: { name: string; feeling: Feeling | undefined }) {
  const { t } = useTranslation();
  const theme = useTheme();
  if (!feeling) {
    return (
      <Text className="text-label font-semibold text-foreground" numberOfLines={1}>
        {name}
      </Text>
    );
  }
  return (
    <View className="flex-row flex-wrap items-center gap-x-xs">
      <Text className="max-w-full text-label font-semibold text-foreground" numberOfLines={2}>
        {name}
      </Text>
      <View className="max-w-full shrink flex-row items-center gap-xs">
        <Text className="text-label font-normal text-muted">{t('members.post.isFeeling')}</Text>
        <Icon name={FEELING_LOOK[feeling].icon} size={18} color={theme.primary} />
        <Text className="shrink text-label font-semibold text-foreground">
          {t(`newPost.feelings.${feeling}`)}
        </Text>
      </View>
    </View>
  );
}
