import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { I18nManager, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { withAlpha } from '@/constants/theme';
import { useScheme, useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/** One pass of the band of light across the shapes (decision 0064). */
const SWEEP_MS = 1500;
/** How wide the band of light is. */
const BAND = 160;

/** One clock for every shape, so the band crosses them all together; nothing while Reduce Motion is on. */
const Sweep = createContext<SharedValue<number> | null>(null);

/**
 * Holds the shapes of a screen that is still loading. Screen readers hear "Loading" once, not each
 * shape, and with Reduce Motion on the shapes stand still.
 */
export function Skeleton({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const still = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (still) return undefined;
    progress.set(
      withRepeat(withTiming(1, { duration: SWEEP_MS, easing: Easing.inOut(Easing.quad) }), -1),
    );
    return () => cancelAnimation(progress);
  }, [progress, still]);

  return (
    <View
      accessible
      accessibilityLabel={t('common.loading')}
      accessibilityState={{ busy: true }}
      testID="skeleton"
    >
      <Sweep.Provider value={still ? null : progress}>{children}</Sweep.Provider>
    </View>
  );
}

/** One shape in the place of a photo, a title or a line of text. Size and corners come from `className`. */
export function SkeletonBlock({ className }: { className: string }) {
  const progress = useContext(Sweep);
  const [width, setWidth] = useState(0);
  return (
    <View
      className={`overflow-hidden bg-tint ${className}`}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {progress && width > 0 ? <Band progress={progress} width={width} /> : null}
    </View>
  );
}

function Band({ progress, width }: { progress: SharedValue<number>; width: number }) {
  const theme = useTheme();
  const scheme = useScheme();
  // The band follows the reading direction: right to left in Arabic.
  const direction = I18nManager.isRTL ? -1 : 1;
  const moving = useAnimatedStyle(() => ({
    transform: [{ translateX: direction * (-BAND + progress.get() * (width + BAND)) }],
  }));
  // A little lighter than the shape in both themes: white in light, the hairline navy in dark.
  const shine = scheme === 'dark' ? theme.hairline : theme.surface;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          top: 0,
          bottom: 0,
          start: 0,
          width: BAND,
          experimental_backgroundImage: `linear-gradient(to right, ${withAlpha(shine, 0)}, ${withAlpha(shine, 0.9)}, ${withAlpha(shine, 0)})`,
        },
        moving,
      ]}
    />
  );
}
