import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

import { usePushRow } from './use-push-row';

/**
 * For people with no account, at the top of the bell page: turns on the news of new wins. It is
 * not shown once they said yes, and after a "no" it leads to the phone's Settings.
 */
export function PushRow() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { row, press } = usePushRow();
  if (row === 'none') return null;

  return (
    <View className="mt-sm flex-row items-center gap-compact rounded-card border border-hairline bg-surface p-md">
      <View
        className="items-center justify-center rounded-full bg-tint"
        style={{ width: size.touch, height: size.touch }}
      >
        <Icon name="bell" size={24} color={theme.primary} />
      </View>
      <Text className="flex-1 text-body font-semibold text-foreground">
        {row === 'ask' ? t('notifications.winNews') : t('notifications.areOff')}
      </Text>
      <Button
        title={row === 'ask' ? t('settings.turnOn') : t('notifications.openSettings')}
        onPress={press}
      />
    </View>
  );
}
