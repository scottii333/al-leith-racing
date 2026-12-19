import { Text, View } from 'react-native';

import { HomeSection } from '@/features/home/home-section';
import { useTranslation } from '@/i18n';
import { stableTiles } from '@/features/public-content/select-public';
import { usePublicContent } from '@/features/public-content/use-public-content';

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <View
      accessible
      accessibilityLabel={`${value} ${label}`}
      className="flex-1 justify-between gap-xs rounded-xl border border-hairline bg-surface p-md"
    >
      <Text className="font-display text-number text-foreground">{value}</Text>
      <Text className="text-caption text-muted">{label}</Text>
    </View>
  );
}

/** The stable's wins as the big navy tile, horses and stables beside it. */
export function StableNumbers() {
  const { t } = useTranslation();
  const { facts } = usePublicContent();
  const { wins, small } = stableTiles(facts);

  return (
    <HomeSection title={t('home.numbers.title')}>
      <View className="flex-row gap-sm">
        <View
          accessible
          accessibilityLabel={`${wins} ${t('home.numbers.wins')} ${t('home.numbers.winsWhere')}`}
          className="flex-1 justify-between gap-sm rounded-xl bg-primary p-md"
        >
          <Text className="text-caption text-on-primary">{t('home.numbers.wins')}</Text>
          <Text className="font-display text-number-lg text-on-primary">{wins}</Text>
          <Text className="text-caption text-on-primary">{t('home.numbers.winsWhere')}</Text>
        </View>
        <View className="flex-1 gap-sm">
          {small.map((figure) => (
            <Tile key={figure.key} value={figure.value} label={t(`home.numbers.${figure.key}`)} />
          ))}
        </View>
      </View>
    </HomeSection>
  );
}
