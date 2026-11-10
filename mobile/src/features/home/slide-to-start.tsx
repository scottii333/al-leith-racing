import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import { I18nManager, PanResponder, Text, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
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
  /** Runs once the round handle reaches the end (by sliding or by tapping). */
  onComplete: () => void;
};

/** Height of the black track, and the gap between its edge and the round handle. */
const TRACK = size.thumb;
const INSET = 6;
const KNOB = TRACK - INSET * 2;
/** How far (as a share of the track) the handle must be dragged before letting go counts. */
const DONE_AT = 0.7;
/** A finger that moves less than this (in points) is a tap, not a drag. */
const TAP_SLOP = 6;
/** A horse with a rider on iPhone. Android's icon set has no horse, so it shows the arrow. */
const HORSE_ICON = { ios: 'figure.equestrian.sports', android: arrowForward().android } as const;

/** The handle's position and what dragging, letting go and tapping do to it. */
function useSlide(onComplete: () => void) {
  const reduceMotion = useReducedMotion();
  const [travel, setTravel] = useState(0);
  const offset = useSharedValue(0);
  const done = useSharedValue(false);
  // Positive = towards the end of the track in the reading direction.
  const direction = I18nManager.isRTL ? -1 : 1;
  const clamp = (dx: number) => Math.min(Math.max(dx * direction, 0), travel);

  const finish = () => {
    if (done.value) return;
    done.value = true;
    onComplete();
  };

  const slideToEnd = () => {
    if (done.value) return;
    if (reduceMotion || travel === 0) {
      offset.value = travel;
      finish();
      return;
    }
    offset.value = withTiming(travel, { duration: 220 }, (ended) => {
      if (ended) scheduleOnRN(finish);
    });
  };

  const goBack = () => {
    offset.value = reduceMotion ? 0 : withSpring(0, { damping: 18, stiffness: 220 });
  };

  // One touch handler for both: a drag moves the handle, a tap (finger barely moved) slides it
  // across. A Pressable around it would take the touch first, so dragging would never start.
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        // Keep the touch once a sideways drag starts, so the page does not take it.
        onPanResponderTerminationRequest: (_, { dx, dy }) =>
          Math.abs(dx) < TAP_SLOP && Math.abs(dy) < TAP_SLOP,
        onPanResponderMove: (_, { dx }) => {
          offset.value = clamp(dx);
        },
        onPanResponderRelease: (_, { dx, dy }) => {
          if (Math.abs(dx) < TAP_SLOP && Math.abs(dy) < TAP_SLOP) slideToEnd();
          else if (travel > 0 && clamp(dx) >= travel * DONE_AT) slideToEnd();
          else goBack();
        },
        onPanResponderTerminate: goBack,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- rebuilt when the track size or motion setting changes
    [travel, reduceMotion],
  );

  const onLayout = (event: LayoutChangeEvent) => {
    setTravel(Math.max(event.nativeEvent.layout.width - KNOB - INSET * 2, 0));
  };

  return { offset, travel, direction, slideToEnd, onLayout, panHandlers: responder.panHandlers };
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
 * A "slide to start" button: a black track with a round cream handle showing a horse. Dragging
 * the handle to the other end runs the action. Tapping it does the same (the handle slides across by itself), so
 * people who cannot drag, and screen-reader users, are never stuck (WCAG 2.5.1).
 */
export function SlideToStart({ title, onComplete }: SlideToStartProps) {
  const slide = useSlide(onComplete);

  return (
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel={title}
      // Screen readers "double-tap to activate" instead of dragging.
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={slide.slideToEnd}
      onLayout={slide.onLayout}
      className="w-full justify-center rounded-full bg-hero-scrim"
      style={{ height: TRACK, padding: INSET }}
      {...slide.panHandlers}
    >
      <TrackLabel title={title} offset={slide.offset} travel={slide.travel} />
      <Knob offset={slide.offset} direction={slide.direction} />
    </View>
  );
}
