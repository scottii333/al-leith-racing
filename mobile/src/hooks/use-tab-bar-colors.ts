import { Platform } from 'react-native';

import { type Palette, type ThemeScheme, withAlpha } from '@/constants/theme';
import { useScheme, useTheme } from '@/hooks/use-theme';

/**
 * The bottom menu's colours on both phones: grey icons that are not chosen, navy for the chosen one.
 * Android also gets the page colour and a soft navy pill instead of its default light blue.
 */
function tabBarColors(theme: Palette, scheme: ThemeScheme) {
  // Both states are set, so iPhone tints both icons the same way (it needs one mode for both).
  const icons = {
    tintColor: theme.primary,
    iconColor: { default: theme['tab-idle'], selected: theme.primary },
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
