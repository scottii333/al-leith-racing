import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** A strip behind the clock and battery, so a page does not scroll under them. Placed after the page's list. */
export function StatusBarStrip() {
  const { top } = useSafeAreaInsets();
  return (
    <View
      pointerEvents="none"
      className="absolute inset-x-0 top-0 bg-background"
      style={{ height: top }}
    />
  );
}

/** The strip for pages with pull-to-refresh: iPhone shows its spinner in that very space, so only Android gets it. */
export function AndroidStatusBarStrip() {
  return Platform.OS === 'android' ? <StatusBarStrip /> : null;
}
