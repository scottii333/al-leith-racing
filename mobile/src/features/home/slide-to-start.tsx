import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { I18nManager, Text, View } from 'react-native';
import {
  GestureDetector,
  useExclusiveGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import type { LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { arrowForward } from '@/components/ui/arrow-icons';
import { palette, size } from '@/constants/theme';

type SlideToStartProps = {
  /** Words in the middle of the track. Also what a screen reader says. */
  title: string;
  /** Runs once the round handle is slid to the end (or a screen reader activates it). */
  onComplete: () => void;
};

/** Height of the black track, and the gap between its edge and the round handle. */
const TRACK = size.thumb;
const INSET = 6;
const KNOB = TRACK - INSET * 2;
/** How far (as a share of the track) the handle must be dragged before letting go counts. */
const DONE_AT = 0.7;
/** A sideways move this long (in points) starts the drag. */
const ACTIVATE = 8;
/** A quick flick (points per second) past this share of the track also counts. */
const FLICK_SPEED = 800;
const FLICK_AT = 0.35;
/** How far a tap nudges the handle, to show that it slides. */
const NUDGE = 36;
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
/** A horse with a rider on iPhone. Android's icon set has no horse, so it shows the arrow. */
const HORSE_ICON = { ios: 'figure.equestrian.sports', android: arrowForward().android } as const;

/** The handle's position, and what dragging, flicking, letting go and tapping do to it. */
function useSlide(onComplete: () => void) {
  const reduceMotion = useReducedMotion();
  const [travel, setTravel] = useState(0);
  const offset = useSharedValue(0);
  const done = useSharedValue(false);
  // Positive = towards the end of the track in the reading direction.
  const direction = I18nManager.isRTL ? -1 : 1;

  const finish = () => onComplete();

  // The handle follows the finger on the UI thread, so it never lags behind it.
  const pan = usePanGesture({
    // Only a sideways drag starts it, so scrolling the page up or down still works.
    activeOffsetX: [-ACTIVATE, ACTIVATE],
    failOffsetY: [-ACTIVATE * 2, ACTIVATE * 2],
    onUpdate: (event) => {
      'worklet';
      if (done.get()) return;
      offset.set(Math.min(Math.max(event.translationX * direction, 0), travel));
    },
    onDeactivate: (event) => {
      'worklet';
      if (done.get()) return;
      const far = travel > 0 && offset.get() >= travel * DONE_AT;
      const flicked =
        event.velocityX * direction > FLICK_SPEED && offset.get() >= travel * FLICK_AT;
      if (far || flicked) {
        done.set(true);
        offset.set(
          reduceMotion
            ? travel
            : withTiming(travel, { duration: 180, easing: EASE_OUT }, () => scheduleOnRN(finish)),
        );
        if (reduceMotion) scheduleOnRN(finish);
      } else {
        offset.set(
          reduceMotion
            ? 0
            : withSpring(0, { duration: 400, dampingRatio: 0.8, velocity: event.velocityX }),
        );
      }
    },
  });

  // A tap does not start: the handle nudges forward and back, to show that it slides.
  const tap = useTapGesture({
    onDeactivate: (_event) => {
      'worklet';
      if (done.get() || reduceMotion) return;
      offset.set(
        withSequence(
          withTiming(Math.min(NUDGE, travel), { duration: 160, easing: EASE_OUT }),
          withSpring(0, { duration: 400, dampingRatio: 0.6 }),
        ),
      );
    },
  });

  // Screen readers have no drag, so their "activate" still starts (WCAG 2.5.1 for them).
  const activate = () => {
    if (done.get()) return;
    done.set(true);
    offset.set(travel);
    finish();
  };

  const onLayout = (event: LayoutChangeEvent) => {
    setTravel(Math.max(event.nativeEvent.layout.width - KNOB - INSET * 2, 0));
  };

  return { offset, travel, direction, activate, onLayout, gesture: useExclusiveGestures(pan, tap) };
}

/** The words and the double arrow. They fade out as the handle passes over them. */
function TrackLabel({
  title,
  offset,
  travel,
}: {
  title: string;
  offset: SharedValue<number>;
  travel: number;
}) {
  const fadeStyle = useAnimatedStyle(() => ({
    opacity: travel === 0 ? 1 : interpolate(offset.value, [0, travel * 0.6], [1, 0], 'clamp'),
  }));
  const chevrons = I18nManager.isRTL
    ? ({ ios: 'chevron.left.2', android: 'keyboard_double_arrow_left' } as const)
    : ({ ios: 'chevron.right.2', android: 'keyboard_double_arrow_right' } as const);

  return (
    <Animated.View
      pointerEvents="none"
      className="absolute inset-0 flex-row items-center"
      style={[{ paddingStart: KNOB + INSET * 2, paddingEnd: INSET * 3 }, fadeStyle]}
    >
      <Text numberOfLines={1} className="flex-1 text-center text-button text-hero-text">
        {title}
      </Text>
      <SymbolView
        name={chevrons}
        size={18}
        weight="semibold"
        tintColor={palette.dark['hero-text']}
        style={{ opacity: 0.7 }}
      />
    </Animated.View>
  );
}

/** The round cream handle with a horse, moved by the drag. */
function Knob({ offset, direction }: { offset: SharedValue<number>; direction: number }) {
  const knobStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value * direction }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      className="items-center justify-center rounded-full bg-hero-logo-tile"
      style={[{ width: KNOB, height: KNOB }, knobStyle]}
    >
      <SymbolView
        name={HORSE_ICON}
        size={26}
        weight="semibold"
        tintColor={palette.dark['hero-button-text']}
        // The horse faces right; in Arabic it turns to face the way it slides.
        style={I18nManager.isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
      />
    </Animated.View>
  );
}

/**
 * "Slide to start": a black track with a round cream handle showing a horse. Only sliding the
 * handle to the other end (or a quick flick) runs the action; a tap just nudges it to show it
 * slides. Screen readers activate it with their own double-tap.
 */
export function SlideToStart({ title, onComplete }: SlideToStartProps) {
  const slide = useSlide(onComplete);

  return (
    <GestureDetector gesture={slide.gesture}>
      <View
        testID="slide-to-start"
        accessible
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={slide.activate}
        onLayout={slide.onLayout}
        className="w-full justify-center rounded-full bg-hero-scrim"
        style={{ height: TRACK, padding: INSET }}
      >
        <TrackLabel title={title} offset={slide.offset} travel={slide.travel} />
        <Knob offset={slide.offset} direction={slide.direction} />
      </View>
    </GestureDetector>
  );
}
