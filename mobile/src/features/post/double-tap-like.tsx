import { type ReactNode, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Icon } from '@/components/ui/icon';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { useToggleLike } from '@/lib/api/likes';

import { DOUBLE_TAP_MS, isDoubleTap } from './double-tap';

const BIG_HEART = 96;

/**
 * Double-tap the photo to like the post, as on Instagram; a second double-tap never takes the like
 * away. Reduce Motion shows no heart animation.
 */
type DoubleTapLikeProps = {
  postKey: string;
  /** True when the person already likes the post, so a double-tap asks our server nothing. */
  liked: boolean;
  children: ReactNode;
  /** What one tap does (play or pause a video). It waits a moment to be sure it is not a double-tap. */
  onSingleTap?: () => void;
  /**
   * False when what is inside has its own buttons (a video), so screen readers reach them; the
   * Like button under the update still likes it.
   */
  accessible?: boolean;
};

export function DoubleTapLike({
  postKey,
  liked,
  children,
  onSingleTap,
  accessible = true,
}: DoubleTapLikeProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const lastTap = useRef(0);
  const single = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(single.current), []);
  const toggleLike = useToggleLike(t('members.post.likeFailed'));
  const heart = useSharedValue(0);
  const heartStyle = useAnimatedStyle(() => ({
    opacity: heart.value > 0 ? Math.min(1, heart.value * 2) : 0,
    transform: [{ scale: heart.value }],
  }));

  const like = () => {
    if (!liked) toggleLike({ id: postKey, liked: true });
    heart.set(
      // Two quick bounces, then it fades: about half a second in all.
      withSequence(
        withTiming(1.2, { duration: 90 }),
        withTiming(0.9, { duration: 70 }),
        withTiming(1.1, { duration: 70 }),
        withTiming(1, { duration: 60 }),
        withTiming(0, { duration: 160 }),
      ),
    );
  };
  const onPress = () => {
    const now = Date.now();
    if (!isDoubleTap(lastTap.current, now)) {
      lastTap.current = now;
      if (onSingleTap) single.current = setTimeout(onSingleTap, DOUBLE_TAP_MS);
      return;
    }
    clearTimeout(single.current);
    lastTap.current = 0;
    like();
  };

  return (
    <Pressable
      accessible={accessible}
      accessibilityRole="image"
      accessibilityHint={t('members.post.doubleTapHint')}
      // A screen reader's double-tap reaches the app as one press, so it likes the photo at once.
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={like}
      onPress={onPress}
    >
      {children}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
        <Animated.View style={heartStyle}>
          <Icon name="heart" size={BIG_HEART} color={theme['hero-text']} filled />
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center', justifyContent: 'center' } });
