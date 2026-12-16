import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { fieldBoxClass, fieldBoxStyle } from '@/components/ui/field-box';
import { Icon } from '@/components/ui/icon';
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

/**
 * The search box, in the same filled box as every form (decision 0070), with an optional round
 * filter button beside it. Like the phone's own search field, its hint sits inside the box.
 */
export function SearchBar({ placeholder, value, onChangeText, filter }: SearchBarProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const box = { focused };
  return (
    <View className="flex-row items-center gap-sm">
      <View
        className={`flex-1 flex-row items-center gap-sm ${fieldBoxClass(box)}`}
        style={fieldBoxStyle(box, theme)}
      >
        <Icon name="search" size={ICON} color={theme.muted} />
        <TextInput
          accessibilityLabel={placeholder}
          placeholder={placeholder}
          placeholderTextColor={theme.muted}
          value={value}
          onChangeText={onChangeText}
          autoCorrect={false}
          returnKeyType="search"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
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
      <Icon name="sliders" size={ICON} color={theme.primary} />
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
