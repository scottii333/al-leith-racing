import { useIsFocused } from 'expo-router';
import { StatusBar, type StatusBarStyle } from 'expo-status-bar';

/**
 * Sets the clock and battery colour only while this screen is showing. A screen in a tab stays
 * open in the background, and without this its white clock would stay on pages with a light top.
 */
export function FocusedStatusBar({ style }: { style: StatusBarStyle }) {
  return useIsFocused() ? <StatusBar style={style} /> : null;
}
