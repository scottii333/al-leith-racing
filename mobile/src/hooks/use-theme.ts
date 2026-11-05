import { useColorScheme } from 'react-native';

import { palette, type Palette, type ThemeScheme } from '@/constants/theme';

/** Whether the phone is in light or dark mode. */
export function useScheme(): ThemeScheme {
  return useColorScheme() === 'dark' ? 'dark' : 'light';
}

/** Colours for code that cannot use a style class. Components should use classes instead. */
export function useTheme(): Palette {
  return palette[useScheme()];
}
