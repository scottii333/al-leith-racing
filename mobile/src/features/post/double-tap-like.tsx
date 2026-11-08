import { SymbolView } from 'expo-symbols';
import { type ReactNode, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { SAMPLE_SIGNED_IN } from '@/lib/data/community';

import { isDoubleTap } from './double-tap';
import { toggleLike, usePostReactions } from './post-reactions';

const BIG_HEART = 96;

/**
 * Double-tap the photo to like the post, as on Instagram: a big white heart pops up and fades.
 * A second double-tap never takes the like away. Reduce Motion shows no heart animation.
 */
export function DoubleTapLike({ postKey, children }: { postKey: string; children: ReactNode }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const lastTap = useRef(0);
  const { likers } = usePostReactions(postKey);
  const heart = useSharedValue(0);
  const heartStyle = useAnimatedStyle(() => ({
    opacity: heart.value > 0 ? Math.min(1, heart.value * 2) : 0,
    transform: [{ scale: heart.value }],
  }));

  const onPress = () => {
    const now = Date.now();
    if (!isDoubleTap(lastTap.current, now)) {
      lastTap.current = now;
      return;
    }
    lastTap.current = 0;
    if (!likers.includes(SAMPLE_SIGNED_IN)) toggleLike(postKey, SAMPLE_SIGNED_IN);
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

  return (
    <Pressable accessibilityHint={t('members.post.doubleTapHint')} onPress={onPress}>
      {children}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
        <Animated.View style={heartStyle}>
          <SymbolView
            name={{ ios: 'heart.fill', android: 'favorite' }}
            size={BIG_HEART}
            tintColor={theme['hero-text']}
          />
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({ center: { alignItems: 'center', justifyContent: 'center' } });
