import { GlassView } from 'expo-glass-effect';
import { type ReactNode, useEffect } from 'react';
import { Platform, View, type ViewStyle } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarShrink } from '@/components/navigation/tab-bar-shrink';
import { palette, radius, size, spacing, type Palette } from '@/constants/theme';
import { useLiquidGlass } from '@/hooks/use-liquid-glass';
import { useTheme } from '@/hooks/use-theme';

/** How small the menu gets while scrolling down: every icon stays, like Instagram's. */
const SMALL_SCALE = 0.84;
const SPRING = { damping: 20, stiffness: 220, mass: 0.8 };
/** Hiding for the keyboard: a short fade that always runs, since fading is fine with Reduce Motion. */
const FADE = { duration: 200, reduceMotion: ReduceMotion.Never };

const capsuleShape: ViewStyle = {
  height: size.tabBar,
  borderRadius: radius.full,
  flexDirection: 'row',
  alignItems: 'center',
  paddingHorizontal: spacing.sm,
};

/** The solid capsule, for Android, older iPhones and Reduce Transparency. Android draws the shadow only from a background set here. */
function solidCapsule(theme: Palette): ViewStyle {
  return {
    ...capsuleShape,
    borderWidth: spacing.hair,
    borderColor: theme.hairline,
    backgroundColor: theme.surface,
    elevation: 8,
    shadowColor: palette.light['hero-scrim'],
  };
}

/** VoiceOver reads the tabs' places ("1 of 4") only from the older tab bar role; Android reads "tablist". */
const TAB_LIST =
  Platform.OS === 'ios' ? { accessibilityRole: 'tabbar' as const } : { role: 'tablist' as const };

/** iPhone's home bar area is tall enough to sit the menu partly inside it; Android's gesture bar is not. */
function bottomGap(inset: number): number {
  return Platform.OS === 'ios' ? Math.max(inset - spacing.sm, spacing.md) : inset + spacing.compact;
}

type ShrinkingCapsuleProps = {
  /** The chosen tab: a new tab starts with the full menu. */
  chosen?: string;
  /** Apple's own bar is inside: it draws its own glass and tells screen readers it is a tab bar. */
  systemBar?: boolean;
  /** While typing on Android the menu fades away, since the keyboard needs the room. */
  hidden?: boolean;
  children: ReactNode;
};

/** The capsule behind the app's own buttons: real glass on newer iPhones, solid elsewhere. */
function CapsuleSurface({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const glass = useLiquidGlass();
  return glass ? (
    <GlassView isInteractive glassEffectStyle="regular" style={capsuleShape}>
      {children}
    </GlassView>
  ) : (
    <View style={solidCapsule(theme)}>{children}</View>
  );
}

/**
 * The public menu floating over the page, so photos scroll behind it: real glass on newer iPhones,
 * solid elsewhere. It shrinks while the page scrolls down, but stays still with Reduce Motion on.
 */
export function ShrinkingCapsule({
  chosen,
  systemBar = false,
  hidden = false,
  children,
}: ShrinkingCapsuleProps) {
  const insets = useSafeAreaInsets();
  const shrunk = useTabBarShrink();
  const reduceMotion = useReducedMotion();

  useEffect(() => shrunk?.set(0), [chosen, shrunk]);

  const shown = useSharedValue(1);
  useEffect(() => shown.set(withTiming(hidden ? 0 : 1, FADE)), [hidden, shown]);

  const progress = useDerivedValue(() =>
    reduceMotion || !shrunk ? 0 : withSpring(shrunk.get(), SPRING),
  );
  const shrink = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [
      // With Reduce Motion it only fades; otherwise it also drops a little as it goes.
      { translateY: reduceMotion ? 0 : (1 - shown.get()) * spacing.lg },
      { scale: 1 - (1 - SMALL_SCALE) * progress.get() },
    ],
  }));

  return (
    <View
      pointerEvents={hidden ? 'none' : 'box-none'}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      className={
        systemBar ? 'absolute inset-x-0 bottom-0' : 'absolute inset-x-0 bottom-0 items-center px-md'
      }
      // Apple's bar sets its own size and distance from the bottom, as in Apple's apps.
      style={systemBar ? undefined : { paddingBottom: bottomGap(insets.bottom) }}
    >
      <Animated.View
        {...(systemBar ? {} : TAB_LIST)}
        pointerEvents="box-none"
        className={systemBar ? 'w-full' : 'w-full max-w-form'}
        style={[{ transformOrigin: 'bottom' }, shrink]}
      >
        {systemBar ? children : <CapsuleSurface>{children}</CapsuleSurface>}
      </Animated.View>
    </View>
  );
}
