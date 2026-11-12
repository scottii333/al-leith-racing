import { Platform, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * The space above the top of a sheet or a page that slides up. On iPhone it is a card that stops
 * below the notch, so nothing is added. On Android it fills the screen, so it keeps clear of the
 * status bar.
 */
export function useSheetTop(gap: number): ViewStyle | undefined {
  const insets = useSafeAreaInsets();
  return Platform.OS === 'android' ? { paddingTop: insets.top + gap } : undefined;
}
