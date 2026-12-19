import { Text, View } from 'react-native';

import { SearchBar } from '@/components/ui/search-bar';
import { useTranslation } from '@/i18n';

type FilterBarProps = {
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  /** The sheet's title, which is also what a screen reader says for the round button. */
  filterTitle: string;
  /** How many choices are on, shown as a small number on the button. */
  count: number;
  onFilter: () => void;
  /** One line saying what is on, for example "53 horses · A–Z". */
  summary: string;
};

/** The owner's search bar, the round Filter button beside it, and the line saying what is on. */
export function FilterBar(props: FilterBarProps) {
  const { placeholder, value, onChangeText, filterTitle, count, onFilter, summary } = props;
  const { t } = useTranslation();
  const label =
    count > 0
      ? t('trainerFilter.withCount', { label: filterTitle, count: String(count) })
      : filterTitle;
  return (
    <View className="gap-xs">
      <SearchBar
        placeholder={placeholder}
        value={value}
        onChangeText={onChangeText}
        filter={{ label, count, onPress: onFilter }}
      />
      <Text
        accessibilityLiveRegion="polite"
        className="pt-thin text-caption font-semibold text-muted"
      >
        {summary}
      </Text>
    </View>
  );
}
