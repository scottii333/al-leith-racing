import { useIsFocused } from 'expo-router';
import { StatusBar, type StatusBarStyle } from 'expo-status-bar';

/**
 * Sets the clock and battery colour only while this screen is showing, so the page under it gets its
 * own back. Use it instead of the navigator's statusBarStyle option, which Android kept after leaving.
 */
export function FocusedStatusBar({ style }: { style: StatusBarStyle }) {
  return useIsFocused() ? <StatusBar style={style} /> : null;
}
