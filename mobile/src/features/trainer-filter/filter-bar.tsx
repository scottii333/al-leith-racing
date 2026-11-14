import { Text, View } from 'react-native';

import { SearchBar } from '@/components/ui/search-bar';
import { useTranslation } from '@/i18n';

type FilterBarProps = {
  placeholder: string;
  /** Typing mode (Updates, Horses). Leave out with `onPress` for a bar that opens the sheet (Races). */
  value?: string;
  onChangeText?: (text: string) => void;
  onPress?: () => void;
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
  const { placeholder, value, onChangeText, onPress, filterTitle, count, onFilter, summary } =
    props;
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
        onPress={onPress}
        filter={{ label, count, onPress: onFilter }}
      />
      <Text
        accessibilityLiveRegion="polite"
        className="px-xs text-caption font-semibold text-muted"
      >
        {summary}
      </Text>
    </View>
  );
}
