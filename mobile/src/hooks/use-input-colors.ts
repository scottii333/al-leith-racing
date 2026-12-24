import { Platform } from 'react-native';

import { useTheme } from '@/hooks/use-theme';

/**
 * The colours of a box people type in, spread onto its TextInput. Android paints the cursor and
 * the marked words teal unless told otherwise; iPhone's own colours stay.
 */
export function useInputColors() {
  const theme = useTheme();
  const placeholderTextColor = theme.muted;
  if (Platform.OS !== 'android') return { placeholderTextColor };
  return {
    placeholderTextColor,
    cursorColor: theme.primary,
    selectionHandleColor: theme.primary,
    selectionColor: theme.hairline,
  };
}
