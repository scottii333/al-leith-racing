import { Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { FEELING_LOOK } from '@/features/new-post/feeling-look';

import type { FeedPost } from './feed-post';

type PostCaptionProps = { post: FeedPost; edge: number; shortened: boolean };

/** Under the photo: the horse, how the trainer felt, and their words. Each shows only when there is one. */
export function PostCaption({ post, edge, shortened }: PostCaptionProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { horse, feeling, description } = post;
  if (!horse && !feeling && !description) return null;
  return (
    <View className="gap-xs" style={{ paddingHorizontal: edge }}>
      {horse || feeling ? (
        <View className="flex-row flex-wrap items-center gap-sm">
          {horse ? <Text className="text-body font-semibold text-foreground">{horse}</Text> : null}
          {feeling ? (
            <View className="flex-row items-center gap-xs">
              <Icon name={FEELING_LOOK[feeling].icon} size={16} color={theme.muted} />
              <Text className="text-caption text-muted">{t(`newPost.feelings.${feeling}`)}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      {description ? (
        <Text className="text-body text-foreground" numberOfLines={shortened ? 3 : undefined}>
          {description}
        </Text>
      ) : null}
    </View>
  );
}
