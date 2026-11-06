import { Text, View } from 'react-native';

import { HomeSection } from '@/features/home/home-section';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { getStatFigures } from '@/lib/data/stable-stats';

type Figure = ReturnType<typeof getStatFigures>[number];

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

/** The stable's wins as the big navy tile, horses and stables beside it (and countries on tablets). */
export function StableNumbers() {
  const { t } = useTranslation();
  const { isTablet } = useScreenSize();
  const find = (key: Figure['key']) => getStatFigures().find((figure) => figure.key === key);
  const wins = find('wins')?.value ?? '';
  const small = (['horses', 'stables', ...(isTablet ? (['countries'] as const) : [])] as const)
    .map(find)
    .filter((figure): figure is Figure => figure !== undefined);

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
        {/* On tablets the three small tiles share two thirds of the row, so "103+" never wraps. */}
        <View className={`gap-sm ${isTablet ? 'flex-row' : ''}`} style={{ flex: isTablet ? 2 : 1 }}>
          {small.map((figure) => (
            <Tile key={figure.key} value={figure.value} label={t(`home.numbers.${figure.key}`)} />
          ))}
        </View>
      </View>
    </HomeSection>
  );
}
