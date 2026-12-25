import { type DimensionValue, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';

type NoMediaProps = {
  width: DimensionValue;
  height: DimensionValue;
  iconSize: number;
  /** What a screen reader says; left out inside a button, which has its own words. */
  label?: string;
};

/** A plain block with the horse sign, in place of a photo or video that cannot be shown. */
export function NoMedia({ width, height, iconSize, label }: NoMediaProps) {
  const theme = useTheme();
  return (
    <View
      accessible={label !== undefined}
      accessibilityLabel={label}
      className="items-center justify-center bg-tint"
      style={{ width, height }}
    >
      <Icon name="horse" size={iconSize} color={theme.muted} />
    </View>
  );
}
