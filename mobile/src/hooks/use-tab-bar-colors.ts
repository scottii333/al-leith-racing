import { I18nManager } from 'react-native';

import type { Palette } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * The iPhone bottom menu's colours: the chosen icon in the brand navy (beige in dark mode), filled, on
 * the glass pill. Android draws its own capsule instead (decision 0053, docs/navigation.md).
 */
function tabBarColors(theme: Palette) {
  // Older iPhones use these colours; iOS 26's glass bar ignores them for the tabs that are not chosen.
  return {
    tintColor: theme.primary,
    iconColor: { default: theme.primary, selected: theme.primary },
  };
}

/** The bottom menu's colours for the current light or dark theme, and its reading direction. Both menus use it. */
export function useTabBarColors() {
  return { ...tabBarColors(useTheme()), ...tabBarDirection };
}

/**
 * Arabic runs the bottom menu right to left. The phone's bar follows the phone's own language, not the app's, unless told.
 */
const tabBarDirection = {
  unstable_nativeProps: { direction: I18nManager.isRTL ? 'rtl' : 'ltr' },
} as const;
