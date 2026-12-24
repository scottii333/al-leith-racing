import { useState } from 'react';
import { I18nManager, Text, TextInput, View } from 'react-native';

import { fieldBoxStyle } from '@/components/ui/field-box';
import { figureText } from '@/constants/theme';
import { useInputColors } from '@/hooks/use-input-colors';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { formatNumber } from '@/lib/format-number';

type StableFigureTileProps = {
  label: string;
  /** The digits typed so far. */
  digits: string;
  onChangeText: (typed: string) => void;
  /** True when this figure is empty or too big; only then is the box red. */
  invalid: boolean;
  /** True when the figure differs from what our server holds. */
  changed: boolean;
  /** Words after the number, such as "AED". */
  unit?: string;
  /** For screen tests. */
  testID?: string;
};

/** Red means an error, the thin ink edge means changed, and the primary edge means typing here. */
function edgeOf(invalid: boolean, focused: boolean, changed: boolean): string {
  if (invalid) return 'border-error';
  if (focused) return 'border-primary';
  return changed ? 'border-foreground' : 'border-field-edge';
}

/**
 * One figure of the stable numbers as a tile: its name above, then a box with the number at the
 * end that shows thousands marks ("2,280,470") and opens the number keyboard.
 */
export function StableFigureTile({
  label,
  digits,
  onChangeText,
  invalid,
  changed,
  unit,
  testID,
}: StableFigureTileProps) {
  const { language } = useTranslation();
  const theme = useTheme();
  const inputColors = useInputColors();
  const [focused, setFocused] = useState(false);
  const edge = edgeOf(invalid, focused, changed);
  return (
    <View className="flex-1 gap-xs">
      <View className="flex-row items-start gap-xs px-xs">
        <Text className="shrink text-caption text-muted">{label}</Text>
        {changed ? <View className="mt-xs h-sm w-sm rounded-full bg-foreground" /> : null}
      </View>
      <View
        className={`min-h-figure flex-row items-center gap-xs rounded-lg border bg-surface px-inset ${edge}`}
        style={fieldBoxStyle({ error: invalid, focused }, theme)}
      >
        <TextInput
          testID={testID}
          accessibilityLabel={unit ? `${label}, ${unit}` : label}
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
          {...inputColors}
          className="min-h-touch flex-1 text-foreground"
          style={[figureText, { textAlign: I18nManager.isRTL ? 'left' : 'right' }]}
        />
        {unit ? <Text className="text-caption text-muted">{unit}</Text> : null}
      </View>
    </View>
  );
}
