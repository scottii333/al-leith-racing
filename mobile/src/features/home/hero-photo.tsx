import { Image, type ImageSource } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

const FADE_MS = 700;
const ZOOM_MS = 5000;
const ZOOM_END = 1.05;

type HeroPhotoProps = {
  source: ImageSource;
  /** Already-translated description for screen readers. */
  alt: string;
  /** The photo on show. The others wait invisible behind it. */
  active: boolean;
  /** When true the photo only swaps, with no slow zoom. */
  reduceMotion: boolean;
};

/** One full-screen photo that fades in and slowly zooms while it is on show, like the website. */
export function HeroPhoto({ source, alt, active, reduceMotion }: HeroPhotoProps) {
  const opacity = useSharedValue(active ? 1 : 0);
  const zoom = useSharedValue(1);

  useEffect(() => {
    opacity.set(withTiming(active ? 1 : 0, { duration: FADE_MS }));
    if (reduceMotion) {
      zoom.set(1);
    } else if (active) {
      zoom.set(withTiming(ZOOM_END, { duration: ZOOM_MS, easing: Easing.out(Easing.quad) }));
    } else {
      // Go back to normal size only after the photo has faded out, so it does not jump.
      zoom.set(withDelay(FADE_MS, withTiming(1, { duration: 0 })));
    }
  }, [active, reduceMotion, opacity, zoom]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: zoom.get() }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, style]}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
    >
      <Image
        source={source}
        alt={alt}
        contentFit="cover"
        style={StyleSheet.absoluteFill}
        // The next photo is on screen soon, so decode them all at once.
        priority="high"
      />
    </Animated.View>
  );
}
