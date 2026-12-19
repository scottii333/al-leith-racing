import { Pressable, ScrollView, Text } from 'react-native';

import { spacing } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import type { PublicWin } from '@/features/public-content/public-views';
import { filterChips, type WinFilter } from '@/lib/data/wins-filter';

type WinFiltersProps = {
  wins: readonly PublicWin[];
  value: WinFilter;
  onChange: (filter: WinFilter) => void;
  /** Space at both ends of the row, so it lines up with the page edges. */
  edge: number;
};

/** The chips: All, Group races, and one per country, each with its count. */
export function WinFilters({ wins, value, onChange, edge }: WinFiltersProps) {
  const { t } = useTranslation();
  const label = (filter: WinFilter, count: number) => {
    const c = String(count);
    if (filter === 'all') return t('winsPage.filters.all', { count: c });
    if (filter === 'group') return t('winsPage.filters.group', { count: c });
    return t('winsPage.filters.country', { country: t(`countries.${filter}`), count: c });
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={t('winsPage.filters.label')}
      contentContainerClassName="gap-sm"
      contentContainerStyle={{ paddingHorizontal: edge, paddingVertical: spacing.xs }}
    >
      {filterChips(wins).map(({ filter, count }) => {
        const on = filter === value;
        return (
          <Pressable
            key={filter}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(filter)}
            className={`min-h-touch justify-center rounded-full px-md active:opacity-70 ${on ? 'bg-foreground' : 'border border-hairline bg-surface'}`}
          >
            <Text className={`text-label ${on ? 'text-background' : 'text-foreground'}`}>
              {label(filter, count)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
