import { isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** The one rule for glass: iPhone, a system that has it (iOS 26 or newer), and "Reduce Transparency" off. */
export function canDrawGlass(reduceTransparency: boolean): boolean {
  return (
    Platform.OS === 'ios' &&
    isLiquidGlassAvailable() &&
    isGlassEffectAPIAvailable() &&
    !reduceTransparency
  );
}

/**
 * True when the phone can draw real Liquid Glass: an iPhone with iOS 26 or newer, and
 * "Reduce Transparency" is off. Everywhere else (Android, older iPhones) it is false,
 * and the caller should draw a plain solid version instead.
 */
export function useLiquidGlass(): boolean {
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    // The "Reduce Transparency" setting exists only on iPhone, so Android and the web skip it.
    if (Platform.OS !== 'ios') return;
    let active = true;
    void AccessibilityInfo.isReduceTransparencyEnabled().then((value) => {
      if (active) setReduceTransparency(value);
    });
    const subscription = AccessibilityInfo.addEventListener(
      'reduceTransparencyChanged',
      setReduceTransparency,
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return canDrawGlass(reduceTransparency);
}
