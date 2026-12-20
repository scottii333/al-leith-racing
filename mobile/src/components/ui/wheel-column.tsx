import { useRef, useState } from 'react';
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  Text,
  View,
} from 'react-native';

import { nearestRow, offsetOfRow, rowLook } from '@/components/ui/wheel-math';
import { size, withAlpha } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const ROW = size.wheelRow;
const BAND = 33;
// A wheel needs equal rows, so its words grow only as far as the row allows.
const WHEEL_MAX_SCALE = 1.2;

type WheelColumnProps = {
  values: readonly string[];
  /** The row now in the middle. */
  index: number;
  /** Called when the wheel comes to rest on a row, or a row is tapped. */
  onSettle: (index: number) => void;
  /** What a screen reader calls this wheel, such as "Hour". */
  label: string;
  testID?: string;
};

/**
 * Our own scrolling wheel: rows snap under the middle band and fade away from it, as on the canvas.
 * It is drawn by us, not the phone, so its words are never cut off at the card's edge.
 */
export function WheelColumn({ values, index, onSettle, label, testID }: WheelColumnProps) {
  const list = useRef<ScrollViewInstance>(null);
  const [viewport, setViewport] = useState(size.yearWheel);
  const [middle, setMiddle] = useState(index);
  const lastRow = values.length - 1;

  const goTo = (row: number) => {
    const next = Math.min(Math.max(0, row), lastRow);
    list.current?.scrollTo({ y: offsetOfRow(next, ROW), animated: true });
    onSettle(next);
  };
  const follow = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const row = nearestRow(nativeEvent.contentOffset.y, ROW, values.length);
    if (row !== middle) setMiddle(row);
  };
  const rest = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) =>
    onSettle(nearestRow(nativeEvent.contentOffset.y, ROW, values.length));

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: values[index] }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) =>
        goTo(index + (nativeEvent.actionName === 'increment' ? 1 : -1))
      }
      testID={testID}
      className="flex-1"
    >
      <ScrollView
        ref={list}
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW}
        decelerationRate="fast"
        scrollEventThrottle={16}
        contentOffset={{ x: 0, y: offsetOfRow(index, ROW) }}
        contentContainerStyle={{ paddingVertical: (viewport - ROW) / 2 }}
        onLayout={({ nativeEvent }) => {
          setViewport(nativeEvent.layout.height);
          list.current?.scrollTo({ y: offsetOfRow(index, ROW), animated: false });
        }}
        onScroll={follow}
        onMomentumScrollEnd={rest}
      >
        {values.map((text, row) => (
          <WheelRow key={text} text={text} distance={row - middle} onPress={() => goTo(row)} />
        ))}
      </ScrollView>
    </View>
  );
}

function WheelRow(props: { text: string; distance: number; onPress: () => void }) {
  const { fontSize, opacity } = rowLook(props.distance);
  return (
    <Pressable
      accessible={false}
      onPress={props.onPress}
      className="items-center justify-center"
      style={{ height: ROW }}
    >
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={WHEEL_MAX_SCALE}
        className="text-foreground"
        style={{ fontSize, opacity }}
      >
        {props.text}
      </Text>
    </Pressable>
  );
}

/** The soft band behind the middle row, drawn once across every wheel of a card. */
export function WheelBand() {
  const theme = useTheme();
  return (
    <View
      pointerEvents="none"
      className="absolute inset-x-md"
      style={{
        top: (size.yearWheel - BAND) / 2,
        height: BAND,
        borderRadius: 12,
        backgroundColor: withAlpha(theme.foreground, 0.08),
      }}
    />
  );
}
