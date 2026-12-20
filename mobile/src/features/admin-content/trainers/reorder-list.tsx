import { type ReactNode, useEffect } from 'react';
import { View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/ui/icon';
import { palette, size, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/** Every row is this high, so a row's place is its number times this; its words stop growing at 1.3 times to fit. */
export const ROW_HEIGHT = size.avatar + spacing.md;
/** The finger must move this far (in points) up or down before the row lifts, so a tap does nothing. */
const LIFT_AFTER = 4;
const SETTLE_MS = 180;
// The held row floats above the others; iPhone draws this shadow, Android its elevation.
const LIFT_SHADOW = {
  shadowColor: palette.light['hero-scrim'],
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
};

type Item = { id: string; label: string; content: ReactNode };

type ReorderListProps = {
  items: readonly Item[];
  /** Called with a row's new place (0 is the first) while it is dragged or moved by a screen reader. */
  onMove: (id: string, to: number) => void;
  /** True while a row is held, so the page under it stops scrolling. */
  onDragging: (dragging: boolean) => void;
};

/**
 * A card of rows that change places by dragging the handle at the end (up and down), as the canvas
 * draws them. A screen reader has no drag, so each row offers "Move up" and "Move down" instead.
 */
export function ReorderList({ items, onMove, onDragging }: ReorderListProps) {
  return (
    <View
      className="rounded-card border border-hairline bg-surface"
      style={{ height: ROW_HEIGHT * items.length }}
    >
      {items.map((item, index) => (
        <DragRow
          key={item.id}
          item={item}
          index={index}
          count={items.length}
          onMove={onMove}
          onDragging={onDragging}
        />
      ))}
    </View>
  );
}

type DragRowProps = {
  item: Item;
  index: number;
  count: number;
  onMove: ReorderListProps['onMove'];
  onDragging: ReorderListProps['onDragging'];
};

/** The place a row eases to, or jumps to when the phone asks for less motion. */
function settle(place: number, still: boolean) {
  'worklet';
  return still ? place * ROW_HEIGHT : withTiming(place * ROW_HEIGHT, { duration: SETTLE_MS });
}

/** A row's place, which follows the finger while its handle is held and eases to its slot otherwise. */
function useDrag({ item, index, count, onMove, onDragging }: DragRowProps) {
  const theme = useTheme();
  const still = useReducedMotion();
  const top = useSharedValue(index * ROW_HEIGHT);
  const slot = useSharedValue(index);
  const startTop = useSharedValue(0);
  const lifted = useSharedValue(false);
  const lastTop = (count - 1) * ROW_HEIGHT;

  // Another row moved past this one: it slides to its new place, unless it is the one in the hand.
  useEffect(() => {
    slot.set(index);
    if (!lifted.get()) top.set(settle(index, still));
  }, [index, lifted, slot, still, top]);

  const pan = usePanGesture({
    activeOffsetY: [-LIFT_AFTER, LIFT_AFTER],
    onActivate: () => {
      'worklet';
      lifted.set(true);
      startTop.set(top.get());
      scheduleOnRN(onDragging, true);
    },
    onUpdate: (event) => {
      'worklet';
      const next = Math.min(Math.max(startTop.get() + event.translationY, 0), lastTop);
      top.set(next);
      const target = Math.round(next / ROW_HEIGHT);
      if (target === slot.get()) return;
      slot.set(target);
      scheduleOnRN(onMove, item.id, target);
    },
    onFinalize: () => {
      'worklet';
      if (!lifted.get()) return;
      lifted.set(false);
      top.set(settle(slot.get(), still));
      scheduleOnRN(onDragging, false);
    },
  });

  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: top.get() }],
    zIndex: lifted.get() ? 1 : 0,
    backgroundColor: lifted.get() ? theme.surface : 'transparent',
    shadowOpacity: lifted.get() ? 0.18 : 0,
    elevation: lifted.get() ? 6 : 0,
  }));
  return { pan, rowStyle };
}

function DragRow(props: DragRowProps) {
  const { item, index, onMove } = props;
  const { t } = useTranslation();
  const theme = useTheme();
  const { pan, rowStyle } = useDrag(props);
  return (
    <Animated.View
      accessible
      accessibilityLabel={item.label}
      accessibilityActions={[
        { name: 'moveUp', label: t('adminContent.trainers.moveUp') },
        { name: 'moveDown', label: t('adminContent.trainers.moveDown') },
      ]}
      onAccessibilityAction={(event) =>
        onMove(item.id, index + (event.nativeEvent.actionName === 'moveUp' ? -1 : 1))
      }
      className="absolute end-0 start-0 top-0 flex-row items-center gap-compact rounded-card px-md"
      style={[LIFT_SHADOW, { height: ROW_HEIGHT }, rowStyle]}
    >
      {item.content}
      <GestureDetector gesture={pan}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="min-h-touch min-w-touch items-center justify-center"
        >
          <Icon name="drag" size={22} color={theme.muted} />
        </View>
      </GestureDetector>
    </Animated.View>
  );
}
