import { SymbolView } from 'expo-symbols';
import { Pressable, Text, TextInput, View } from 'react-native';

import { inputText, size, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type FilterButton = { label: string; count: number; onPress: () => void };

type SearchBarProps = {
  placeholder: string;
  /** The words typed so far. */
  value: string;
  onChangeText: (text: string) => void;
  /** The round filter button beside the bar, with how many choices are on. */
  filter?: FilterButton;
};

const ICON = 18;
const BADGE = spacing.md + spacing.xs;

/** A rounded search bar with an optional round filter button beside it (approved design C). */
export function SearchBar({ placeholder, value, onChangeText, filter }: SearchBarProps) {
  const theme = useTheme();
  return (
    <View className="flex-row items-center gap-sm">
      <View className="min-h-control flex-1 flex-row items-center gap-sm rounded-full border border-hairline bg-surface px-md">
        <SymbolView
          name={{ ios: 'magnifyingglass', android: 'search' }}
          size={ICON}
          tintColor={theme.muted}
        />
        <TextInput
          accessibilityLabel={placeholder}
          placeholder={placeholder}
          placeholderTextColor={theme.muted}
          value={value}
          onChangeText={onChangeText}
          autoCorrect={false}
          returnKeyType="search"
          className="flex-1 py-sm text-foreground"
          style={inputText}
        />
      </View>
      {filter ? <FilterIcon {...filter} /> : null}
    </View>
  );
}

function FilterIcon({ label, count, onPress }: FilterButton) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="items-center justify-center rounded-full bg-tint active:opacity-70"
      style={{ width: size.control, height: size.control }}
    >
      <SymbolView
        name={{ ios: 'slider.horizontal.3', android: 'tune' }}
        size={ICON}
        tintColor={theme.primary}
      />
      {count > 0 ? (
        <View
          accessible={false}
          className="absolute items-center justify-center rounded-full bg-primary px-xs"
          style={{ top: 0, end: 0, minWidth: BADGE }}
        >
          <Text className="text-caption font-semibold text-on-primary">{count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
