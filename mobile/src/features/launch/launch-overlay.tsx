import { useCallback, useEffect, useState } from 'react';
import { I18nManager, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Logo } from '@/components/ui/logo';
import { spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenReader } from '@/hooks/use-screen-reader';
import { useTranslation } from '@/i18n';
import { getSession } from '@/lib/session';

import { CREST, crestGlide, markLeft, TIMING } from './launch-motion';

// The brand's own "settle" curve: quick to start, gentle to land.
const GLIDE_EASING = Easing.bezier(0.6, 0, 0.2, 1);
// Plays once per app start, even if the frame around it is drawn again.
let played = false;

/**
 * The two seconds after the app opens (decision 0024): the launch screen gains the name, then the
 * crest glides into the Welcome screen's brand mark. A tap skips it; people who asked for less
 * motion, use a screen reader, or open signed in (no Welcome screen) go straight to the app.
 */
export function LaunchOverlay() {
  const reduceMotion = useReducedMotion();
  const screenReaderOn = useScreenReader();
  const [done, setDone] = useState(played || getSession() !== undefined);
  // Kept the same between draws, so drawing again never restarts the motion.
  const finish = useCallback(() => setDone(true), []);

  useEffect(() => {
    played = true;
  }, []);

  // The phone answers "is a screen reader on?" a moment after the first draw, so this is checked each draw.
  // Once skipped it stays skipped, so turning the screen reader off later never plays it mid-use.
  const skip = reduceMotion || screenReaderOn;
  if (skip && !done) setDone(true);
  if (done || skip) return null;
  return <LaunchMotion onDone={finish} />;
}

function LaunchMotion({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  // The same padding as the Welcome screen, so the crest lands exactly on its brand mark.
  const welcome = useSafePadding({ top: spacing.md, side: spacing.lg });
  const glide = crestGlide({
    width,
    height,
    markLeft: markLeft(
      width,
      { left: welcome.paddingLeft, right: welcome.paddingRight },
      I18nManager.isRTL,
    ),
    markTop: welcome.paddingTop,
  });
  const name = useSharedValue(0);
  const move = useSharedValue(0);
  const background = useSharedValue(1);
  const crest = useSharedValue(1);

  useEffect(() => {
    const finish = (complete?: boolean) => {
      'worklet';
      if (complete) scheduleOnRN(onDone);
    };
    name.value = withTiming(1, { duration: TIMING.nameIn });
    move.value = withDelay(
      TIMING.hold,
      withTiming(1, { duration: TIMING.glide, easing: GLIDE_EASING }),
    );
    background.value = withDelay(
      TIMING.backgroundOutAt,
      withTiming(0, { duration: TIMING.backgroundOut }),
    );
    crest.value = withDelay(
      TIMING.hold + TIMING.glide,
      withTiming(0, { duration: TIMING.crestOut }, finish),
    );
  }, [name, move, background, crest, onDone]);

  const backgroundStyle = useAnimatedStyle(() => ({ opacity: background.value }));
  const nameStyle = useAnimatedStyle(() => ({ opacity: name.value * (1 - move.value * 3) }));
  const crestStyle = useAnimatedStyle(() => ({
    opacity: crest.value,
    transform: [
      { translateX: glide.dx * move.value },
      { translateY: glide.dy * move.value },
      { scale: 1 + (glide.scale - 1) * move.value },
    ],
  }));

  return (
    <Pressable
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onPress={onDone}
      style={StyleSheet.absoluteFill}
    >
      <Animated.View className="bg-background" style={[StyleSheet.absoluteFill, backgroundStyle]} />
      <Animated.View
        className="absolute items-center justify-center rounded-xl bg-hero-logo-tile"
        style={[
          { width: CREST, height: CREST, left: (width - CREST) / 2, top: (height - CREST) / 2 },
          crestStyle,
        ]}
      >
        <Logo size={CREST - spacing.edge} alt={t('welcome.logoAlt')} />
      </Animated.View>
      <Animated.Text
        className="absolute inset-x-0 text-center font-display text-section-lg text-foreground"
        style={[{ top: (height + CREST) / 2 + spacing.md }, nameStyle]}
      >
        {/* The brand name is the same in every language, so it is not in src/messages. */}
        Al Leith Racing
      </Animated.Text>
    </Pressable>
  );
}
