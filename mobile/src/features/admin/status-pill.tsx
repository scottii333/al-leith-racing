import { Text, View } from 'react-native';

import { useTranslation } from '@/i18n';

/** "Active" on a small cream pill. Invited and removed accounts come with our server. */
export function StatusPill() {
  const { t } = useTranslation();
  return (
    <View className="rounded-full bg-tint px-sm py-hair">
      <Text className="text-caption font-semibold text-primary">{t('admin.active')}</Text>
    </View>
  );
}
