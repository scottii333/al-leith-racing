import { Platform } from 'react-native';

import { type Palette, type ThemeScheme, withAlpha } from '@/constants/theme';
import { useScheme, useTheme } from '@/hooks/use-theme';

/**
 * Brand colours for Android's Material bar, replacing its default light-blue pill.
 * iPhone gets nothing here, so it keeps the system's Liquid Glass colours.
 */
function androidBarColors(theme: Palette, scheme: ThemeScheme) {
  if (Platform.OS !== 'android') return {};
  // Unselected tabs are a soft version of the text colour, so nothing on the bar reads as blue.
  const idle = withAlpha(theme.foreground, 0.6);
  return {
    backgroundColor: theme.background,
    indicatorColor: withAlpha(theme.primary, scheme === 'dark' ? 0.18 : 0.12),
    rippleColor: withAlpha(theme.primary, 0.12),
    iconColor: { default: idle, selected: theme.primary },
    labelStyle: {
      default: { color: idle },
      selected: { color: theme.primary, fontWeight: '600' as const },
    },
  };
}

/** The Android bar colours for the current light or dark theme. Both tab bars use it. */
export function useAndroidTabColors() {
  return androidBarColors(useTheme(), useScheme());
}
