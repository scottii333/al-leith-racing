import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { fieldBoxClass, fieldBoxStyle } from '@/components/ui/field-box';
import { filterButtonLook } from '@/components/ui/filter-button-look';
import { Icon } from '@/components/ui/icon';
import { inputText, size, spacing } from '@/constants/theme';
import { useInputColors } from '@/hooks/use-input-colors';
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

const ICON = 20;
const FILTER_ICON = 22;
// The canvas badge is 18 across, hangs 6 above and 4 past the button's end corner.
const BADGE = spacing.md + spacing.thin;

/**
 * The search box, in the same filled box as every form (decision 0070), with an optional round
 * filter button beside it. Like the phone's own search field, its hint sits inside the box.
 */
export function SearchBar({ placeholder, value, onChangeText, filter }: SearchBarProps) {
  const theme = useTheme();
  const inputColors = useInputColors();
  const [focused, setFocused] = useState(false);
  const box = { focused, slim: true };
  return (
    <View className="flex-row items-center gap-snug">
      <View
        className={`flex-1 flex-row items-center gap-snug ${fieldBoxClass(box)}`}
        style={fieldBoxStyle(box, theme)}
      >
        <Icon name="search" size={ICON} color={theme.muted} />
        <TextInput
          accessibilityLabel={placeholder}
          placeholder={placeholder}
          {...inputColors}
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
  const look = filterButtonLook(count);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={`items-center justify-center rounded-full active:opacity-70 ${look.box}`}
      style={{ width: size.touch, height: size.touch }}
    >
      <Icon name="sliders" size={FILTER_ICON} color={theme[look.icon]} />
      {count > 0 ? (
        <View
          accessible={false}
          className="absolute items-center justify-center rounded-full bg-badge px-xs"
          style={{
            top: -(spacing.sm - spacing.thin),
            end: -spacing.xs,
            minWidth: BADGE,
            height: BADGE,
          }}
        >
          <Text className="text-eyebrow font-bold text-on-badge">{count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
