import { GlassView } from 'expo-glass-effect';
import { type ReactNode, useEffect } from 'react';
import { I18nManager, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { popupCardLook } from '@/components/ui/popup-card-look';
import { POPUP_SPRING, popupFrame, popupOrigin } from '@/components/ui/popup-motion';
import type { WheelPlacement } from '@/components/ui/wheel-placement';
import { radius } from '@/constants/theme';
import { useLiquidGlass } from '@/hooks/use-liquid-glass';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

type PopupSurfaceProps = {
  /** Where the card goes; the layer alone shows until it is known. */
  place: WheelPlacement | undefined;
  width: number;
  onClose: () => void;
  children: ReactNode;
};

/**
 * The transparent layer that closes the card on a tap outside, and the card itself at its place:
 * Liquid Glass on iOS 26 or newer, a solid card elsewhere, grown out of its box. The caller gives
 * it a full-size parent.
 */
export function PopupSurface({ place, width, onClose, children }: PopupSurfaceProps) {
  const { t } = useTranslation();
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
        className="absolute inset-0"
        onPress={onClose}
        testID="popup-backdrop"
      />
      {place ? (
        <PopupCardBody place={place} width={width}>
          {children}
        </PopupCardBody>
      ) : null}
    </>
  );
}

type CardBodyProps = { place: WheelPlacement; width: number; children: ReactNode };

/** Mounted once the place is known, so it grows out of its box each time a card opens. */
function PopupCardBody({ place, width, children }: CardBodyProps) {
  const glass = useLiquidGlass();
  const look = popupCardLook(glass, useTheme().foreground);
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (!reduceMotion) progress.set(withSpring(1, POPUP_SPRING));
  }, [progress, reduceMotion]);
  // Only transform and opacity move, never the size, so nothing is laid out again while it opens.
  const grow = useAnimatedStyle(() => {
    const { opacity, scale } = popupFrame(progress.get(), reduceMotion);
    return { opacity, transform: [{ scale }] };
  });

  return (
    <Animated.View
      className={`absolute overflow-hidden rounded-popup ${look.cardClass}`}
      style={[
        {
          start: place.start,
          top: place.top,
          width,
          height: place.height,
          borderCurve: 'continuous',
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.18)',
          transformOrigin: popupOrigin(place.above, I18nManager.isRTL),
        },
        grow,
      ]}
    >
      {glass ? (
        <GlassView
          glassEffectStyle="regular"
          colorScheme="auto"
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { borderRadius: radius.popup }]}
        />
      ) : null}
      {children}
    </Animated.View>
  );
}
