import { Pressable, ScrollView, Text } from 'react-native';

import { spacing } from '@/constants/theme';
import { useTranslation } from '@/i18n';

import { searchChips, type SearchFilter, type SearchResult } from './search-results';

type SearchChipsProps = {
  results: readonly SearchResult[];
  value: SearchFilter;
  onChange: (filter: SearchFilter) => void;
};

const LABEL_KEYS = {
  all: 'search.filters.all',
  win: 'search.filters.wins',
  trainer: 'search.filters.team',
} as const;

/** The chips above the results: All, Wins and Team, each with how many it holds. */
export function SearchChips({ results, value, onChange }: SearchChipsProps) {
  const { t } = useTranslation();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={t('search.filters.label')}
      contentContainerClassName="gap-sm"
      contentContainerStyle={{ paddingVertical: spacing.xs }}
    >
      {searchChips(results).map(({ filter, count }) => {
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
              {t(LABEL_KEYS[filter], { count: String(count) })}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
