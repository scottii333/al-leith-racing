import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Material 3's navigation bar height (m3.material.io, "Navigation bar", container height 80dp). */
const ANDROID_TAB_BAR = 80;

/**
 * Room to leave at the bottom of a sheet so the tab bar does not cover it. On Android the sheets
 * open as pages inside the tabs and the tab bar stays on top; on iPhone they cover it. While the
 * keyboard is open it covers the tab bar, so no room is needed then.
 */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  const [keyboard, setKeyboard] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const shown = Keyboard.addListener('keyboardDidShow', () => setKeyboard(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  if (Platform.OS !== 'android' || keyboard) return 0;
  return ANDROID_TAB_BAR + insets.bottom;
}
