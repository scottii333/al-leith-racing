import { useState } from 'react';
import { I18nManager, Text, TextInput, View } from 'react-native';

import { inputText } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { formatNumber } from '@/lib/format-number';

type StableFigureRowProps = {
  label: string;
  /** The digits typed so far. */
  digits: string;
  onChangeText: (typed: string) => void;
  /** True when this figure is empty or too big; the box turns red. */
  invalid: boolean;
  /** For screen tests. */
  testID?: string;
};

/**
 * One line of the stable numbers: its name, and the figure in a box at the end that shows
 * thousands marks ("2,280,470") and opens the number keyboard. The box is plain until it is tapped.
 */
export function StableFigureRow({
  label,
  digits,
  onChangeText,
  invalid,
  testID,
}: StableFigureRowProps) {
  const { language } = useTranslation();
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const edge = invalid ? 'border-error' : focused ? 'border-primary' : 'border-transparent';
  return (
    <View className="min-h-row flex-row items-center gap-sm px-md py-xs">
      <Text className="flex-1 text-body text-foreground">{label}</Text>
      <TextInput
        testID={testID}
        accessibilityLabel={label}
        value={digits === '' ? '' : formatNumber(Number(digits), language)}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        inputMode="numeric"
        autoComplete="off"
        autoCorrect={false}
        selectTextOnFocus
        placeholder="0"
        placeholderTextColor={theme.muted}
        className={`min-h-control w-2/5 rounded-lg border px-sm py-xs text-foreground ${edge} ${focused ? 'bg-field' : 'bg-transparent'}`}
        style={[inputText, { textAlign: I18nManager.isRTL ? 'left' : 'right' }]}
      />
    </View>
  );
}
