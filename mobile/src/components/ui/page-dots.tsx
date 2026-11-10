import { View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

type PageDotsProps = {
  count: number;
  /** The page as a fraction while it moves, from `usePageProgress`. */
  progress: SharedValue<number>;
  /** Height and width of a resting dot. */
  dot: number;
  /** Width of the open page's long line. */
  long: number;
  gap: number;
};

/**
 * Dots under a sideways list. The open page's dot is a long line that stretches from one dot to
 * the next while the finger moves. Stretching changes width, an agreed exception to the
 * "move and fade only" motion rule (docs/decisions/0031-page-dots.md); the colour only fades.
 */
export function PageDots({ count, progress, dot, long, gap }: PageDotsProps) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="flex-row justify-center"
      style={{ gap }}
    >
      {Array.from({ length: count }, (_, position) => (
        <Dot key={position} position={position} progress={progress} dot={dot} long={long} />
      ))}
    </View>
  );
}

type DotProps = { position: number; progress: SharedValue<number>; dot: number; long: number };

/** One dot. How "open" it is (0 to 1) depends on how close the list is to its page. */
function Dot({ position, progress, dot, long }: DotProps) {
  const widthStyle = useAnimatedStyle(() => {
    const near = Math.max(0, 1 - Math.abs(progress.value - position));
    return { width: dot + (long - dot) * near };
  });
  const fillStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - Math.abs(progress.value - position)),
  }));

  return (
    <Animated.View
      className="overflow-hidden rounded-full bg-hairline"
      style={[{ height: dot }, widthStyle]}
    >
      <Animated.View className="absolute inset-0 bg-primary" style={fillStyle} />
    </Animated.View>
  );
}
