import { useEffect } from 'react';
import { I18nManager } from 'react-native';
import Animated, {
  ReduceMotion,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { pillOffset, toTranslateX } from '@/components/navigation/pill-offset';
import { radius } from '@/constants/theme';

const PILL = { width: 60, height: 48 };
export const PILL_WIDTH = PILL.width;
export const GLIDE = { damping: 18, stiffness: 240, mass: 0.7, reduceMotion: ReduceMotion.System };
/** How much bigger the highlight gets while a finger holds it. */
const LIFTED_SCALE = 1.15;

export type PillMotion = {
  /** Where the highlight is now, as a sideways move from the start edge. */
  x: SharedValue<number>;
  /** Where it rests: behind the chosen tab. */
  home: SharedValue<number>;
  /** 0 at rest, 1 while a finger holds it. */
  lift: SharedValue<number>;
  shown: boolean;
};

type PillPlace = {
  /** The chosen tab among the ones shown; -1 when none is chosen. */
  index: number;
  count: number;
  /** The width the tabs share. */
  width: number;
  /** Whether it glides to the next tab; the members' Android menu keeps its jump. */
  glide: boolean;
};

/** Where the highlight is, kept behind the chosen tab. Arabic mirrors it, and Reduce Motion makes it move at once. */
export function usePillMotion({ index, count, width, glide }: PillPlace): PillMotion {
  const target = pillOffset(index, count, width, PILL.width);
  const x = useSharedValue(0);
  const home = useSharedValue(0);
  const lift = useSharedValue(0);
  const placed = useSharedValue(false);

  useEffect(() => {
    if (target === null) return;
    const position = toTranslateX(target, I18nManager.isRTL);
    home.set(position);
    // The first position is set straight away, so the highlight does not fly in when the menu appears.
    x.set(glide && placed.get() ? withSpring(position, GLIDE) : position);
    placed.set(true);
  }, [target, glide, x, home, placed]);

  return { x, home, lift, shown: target !== null };
}

/** Sends the highlight back behind the chosen tab, after a drag that did not switch tabs. */
export function settlePill({ x, home }: PillMotion): void {
  x.set(withSpring(home.get(), GLIDE));
}

/** The highlight behind the chosen tab. It glides between tabs, as the iPhone's own menu does. */
export function SlidingPill({ motion, color }: { motion: PillMotion; color: string }) {
  const { x, lift } = motion;
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { scale: 1 + (LIFTED_SCALE - 1) * lift.get() }],
  }));
  if (!motion.shown) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', ...PILL, borderRadius: radius.full, backgroundColor: color },
        style,
      ]}
    />
  );
}
