import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { size, spacing } from '@/constants/theme';
import { useKeyboardOpen } from '@/hooks/use-keyboard-open';

/** Android's floating capsule with the gaps above and below it (`FloatingTabBar`, decision 0053). */
const ANDROID_TAB_BAR = size.tabBar + spacing.sm + spacing.compact;

/**
 * Room at the bottom of a sheet so the tab bar does not cover it, since on Android sheets open
 * inside the tabs and the bar stays on top. While the keyboard is open the bar steps aside, so no
 * room is needed then.
 */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardOpen();
  if (Platform.OS !== 'android' || keyboard) return 0;
  return ANDROID_TAB_BAR + insets.bottom;
}
