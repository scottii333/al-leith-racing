import { DarkTheme, DefaultTheme } from 'expo-router';

import { useScheme, useTheme } from '@/hooks/use-theme';

/**
 * Makes the title bar and back button use our brand colours. Without it, the
 * title stays black on the dark page.
 */
export function useNavigationTheme() {
  const scheme = useScheme();
  const theme = useTheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;

  return {
    ...base,
    colors: {
      ...base.colors,
      background: theme.background,
      card: theme.background,
      text: theme.foreground,
      primary: theme.primary,
      border: theme.border,
    },
  };
}
