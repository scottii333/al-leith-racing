import { I18nManager, Platform } from 'react-native';

import { type Palette, type ThemeScheme, withAlpha } from '@/constants/theme';
import { useScheme, useTheme } from '@/hooks/use-theme';

/**
 * The bottom menu's colours: the chosen icon in the brand navy (beige in dark mode), filled, on a pill.
 * Android draws the other icons navy too; iPhone's glass bar keeps them black (docs/navigation.md).
 */
function tabBarColors(theme: Palette, scheme: ThemeScheme) {
  // Older iPhones and Android use the default colour; iOS 26's glass bar ignores it.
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

/** The bottom menu's colours for the current light or dark theme, and its reading direction. Both menus use it. */
export function useTabBarColors() {
  return { ...tabBarColors(useTheme(), useScheme()), ...tabBarDirection };
}

/**
 * Arabic runs the bottom menu right to left. The phone's bar follows the phone's own language, not the app's, unless told.
 */
const tabBarDirection = {
  unstable_nativeProps: { direction: I18nManager.isRTL ? 'rtl' : 'ltr' },
} as const;
