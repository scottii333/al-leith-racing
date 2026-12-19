import { Text, type TextStyle, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';
import { initials } from '@/lib/initials';

type InitialsTileProps = {
  /** The full name; only its first letters are shown. */
  name: string;
  /** The width; "100%" fills a card. */
  size: number | '100%';
  /** Taller than wide for portrait cards. Square by default. */
  height?: number;
  /** How round the corners are. A circle by default. */
  corner?: number;
  /** The letters' size and weight as style classes, for example "font-display text-section". */
  textClassName: string;
  textStyle?: TextStyle;
};

/**
 * Letters for a public Team page trainer with no portrait; app accounts show the logo instead.
 * The colours come from the theme in code, because colour classes hid the letters in dark mode on Android.
 */
export function InitialsTile({ name, size, textClassName, textStyle, ...rest }: InitialsTileProps) {
  const height = rest.height ?? size;
  const corner = rest.corner ?? (typeof size === 'number' ? size / 2 : 0);
  const theme = useTheme();
  const letters = initials(name);
  const iconSize = typeof size === 'number' ? Math.round(size * 0.5) : 32;
  return (
    // The name is always written next to the tile, so the letters are not read aloud twice.
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="items-center justify-center"
      style={{ width: size, height, borderRadius: corner, backgroundColor: theme.primary }}
    >
      {letters ? (
        <Text className={textClassName} style={[{ color: theme['on-primary'] }, textStyle]}>
          {letters}
        </Text>
      ) : (
        <Icon name="user" size={iconSize} color={theme['on-primary']} />
      )}
    </View>
  );
}
