import { Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/** A chat bubble in a circle and "No comments yet." in the middle of the free space, as every empty screen does. */
export function NoComments() {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <View className="flex-1 items-center justify-center gap-md">
      <View
        className="items-center justify-center rounded-full bg-tint"
        style={{ width: size.emptyCircle, height: size.emptyCircle }}
      >
        <Icon name="chat" size={40} color={theme.primary} />
      </View>
      <Text className="text-center text-body text-muted">{t('comments.empty')}</Text>
    </View>
  );
}
