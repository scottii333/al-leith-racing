import { Platform } from 'react-native';

import { type Palette, type ThemeScheme, withAlpha } from '@/constants/theme';
import { useScheme, useTheme } from '@/hooks/use-theme';

/**
 * The bottom menu's colours on both phones: every icon in the brand navy (beige in dark mode), and
 * the chosen one marked by the pill behind it. Android also gets the page colour and a soft navy pill.
 */
function tabBarColors(theme: Palette, scheme: ThemeScheme) {
  // Both states are set, or iPhone draws the icons that are not chosen near-black.
  const icons = {
    tintColor: theme.primary,
    iconColor: { default: theme.primary, selected: theme.primary },
  };
  if (Platform.OS !== 'android') return icons;
  return {
    ...icons,
    backgroundColor: theme.background,
    indicatorColor: withAlpha(theme.primary, scheme === 'dark' ? 0.18 : 0.12),
    rippleColor: withAlpha(theme.primary, 0.12),
  };
}

/** The bottom menu's colours for the current light or dark theme. Both menus use it. */
export function useTabBarColors() {
  return tabBarColors(useTheme(), useScheme());
}
