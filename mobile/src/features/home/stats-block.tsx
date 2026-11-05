import { Text, View } from 'react-native';

import { getStatFigures } from '@/lib/data/stable-stats';
import { useTranslation } from '@/i18n';

/** The stable in four numbers, on a dark block. Two by two on a phone, four across on a tablet. */
export function StatsBlock() {
  const { t } = useTranslation();

  return (
    <View className="flex-row flex-wrap gap-y-lg rounded-xl bg-primary p-lg">
      {getStatFigures().map((figure) => (
        <View
          key={figure.key}
          accessible
          accessibilityLabel={`${figure.value} ${t(`home.stats.${figure.key}`)}`}
          className="w-1/2 gap-xs tablet:w-1/4"
        >
          <Text className="text-display text-on-primary">{figure.value}</Text>
          <Text className="text-caption text-on-primary">{t(`home.stats.${figure.key}`)}</Text>
        </View>
      ))}
    </View>
  );
}
