import { GlassView } from 'expo-glass-effect';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FocusedStatusBar } from '@/components/ui/focused-status-bar';
import { GlassPill } from '@/components/ui/glass-pill';
import type { IconName } from '@/components/ui/icon';
import { size, spacing } from '@/constants/theme';
import { useLiquidGlass } from '@/hooks/use-liquid-glass';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScheme } from '@/hooks/use-theme';

export type HeaderButton = { label: string; icon: IconName; onPress: () => void };

type ScrollHeaderProps = {
  /** True once the page has scrolled past its top photo or cover (from `useCoverPassed`). */
  passed: boolean;
  /** Shown in the bar once it has a background, already translated. */
  title: string;
  start?: HeaderButton;
  end?: HeaderButton;
  /** False when the top of the page is light (a horse with no photo), so the buttons use page colours. */
  onPhoto?: boolean;
  /** True over a navy cover (a profile): the buttons are see-through navy circles when not glass. */
  scrim?: boolean;
  /** True over a cover of any colour (a horse): the buttons are white circles over it, never glass. */
  chip?: boolean;
};

/** How tall the bar is, clock area included, so a screen knows when its cover has gone under it. */
export function useScrollHeaderHeight() {
  return useSafeAreaInsets().top + spacing.sm * 2 + size.touch;
}

/**
 * The buttons that float over a page with a photo or navy cover at the top. Over the cover they
 * are light glass; once it scrolls away a bar fades in behind them (glass on new iPhones, a plain
 * page-coloured bar elsewhere), covering the clock and showing the title (decision 0042).
 */
export function ScrollHeader(props: ScrollHeaderProps) {
  const { passed, title, start, end, onPhoto = true, scrim = false, chip = false } = props;
  const scheme = useScheme();
  const padding = useSafePadding({ top: spacing.sm, side: spacing.md });
  const light = onPhoto && !passed;

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 top-0 flex-row items-center gap-sm"
      style={{ ...padding, paddingBottom: spacing.sm }}
    >
      <FocusedStatusBar style={light || scheme === 'dark' ? 'light' : 'dark'} />
      <BarBackground passed={passed} />
      <Slot button={start} light={light} scrim={scrim} chip={chip} />
      <View
        className="flex-1"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {passed ? (
          <Animated.Text
            entering={FadeIn}
            exiting={FadeOut}
            numberOfLines={1}
            className="text-center text-label text-foreground"
          >
            {title}
          </Animated.Text>
        ) : null}
      </View>
      <Slot button={end} light={light} scrim={scrim} chip={chip} />
    </View>
  );
}

/** One button, or an empty space of the same size so the title stays centred. */
function Slot(props: {
  button: HeaderButton | undefined;
  light: boolean;
  scrim: boolean;
  chip: boolean;
}) {
  const { button, light, scrim, chip } = props;
  if (!button) return <View className="min-w-touch" />;
  return <GlassPill {...button} onPhoto={light} scrim={scrim} chip={chip} />;
}

/**
 * Glass is faded with its own setting, not with see-through, because Apple's glass stops drawing
 * when made see-through. Fades are skipped when the phone asks for reduced motion.
 */
function BarBackground({ passed }: { passed: boolean }) {
  const glass = useLiquidGlass();
  const scheme = useScheme();
  const reduceMotion = useReducedMotion();
  if (glass)
    return (
      <GlassView
        pointerEvents="none"
        colorScheme={scheme}
        glassEffectStyle={{ style: passed ? 'regular' : 'none', animate: !reduceMotion }}
        style={StyleSheet.absoluteFill}
      />
    );
  return passed ? (
    <Animated.View
      pointerEvents="none"
      entering={FadeIn}
      exiting={FadeOut}
      className="absolute inset-0 border-b border-hairline bg-background"
    />
  ) : null;
}
