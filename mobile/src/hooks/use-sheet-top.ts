import { Platform, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Space above a sheet or a page that slides up: none on iPhone, where it is a card below the notch.
 * On Android it fills the screen, so it keeps clear of the status bar.
 */
export function useSheetTop(gap: number): ViewStyle | undefined {
  const insets = useSafeAreaInsets();
  return Platform.OS === 'android' ? { paddingTop: insets.top + gap } : undefined;
}
