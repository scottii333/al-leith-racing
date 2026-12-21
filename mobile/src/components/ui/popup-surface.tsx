import { type ReactNode, useEffect } from 'react';
import { I18nManager, Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { popupCardLook } from '@/components/ui/popup-card-look';
import { POPUP_SPRING, popupFrame, popupOrigin } from '@/components/ui/popup-motion';
import type { WheelPlacement } from '@/components/ui/wheel-placement';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

type PopupSurfaceProps = {
  /** Where the card goes; the layer alone shows until it is known. */
  place: WheelPlacement | undefined;
  width: number;
  /** The card is only as tall as its content, up to its place's height, and keeps the edge next to its box. */
  fit?: boolean;
  onClose: () => void;
  children: ReactNode;
};

/**
 * The transparent layer that closes the card on a tap outside, and the card itself at its place:
 * the same fill and edge as the input boxes, grown out of its box. The caller gives
 * it a full-size parent.
 */
export function PopupSurface({ place, width, fit, onClose, children }: PopupSurfaceProps) {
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
        <PopupCardBody place={place} width={width} fit={fit}>
          {children}
        </PopupCardBody>
      ) : null}
    </>
  );
}

type CardBodyProps = {
  place: WheelPlacement;
  width: number;
  fit?: boolean;
  children: ReactNode;
};

/** Mounted once the place is known, so it grows out of its box each time a card opens. */
function PopupCardBody({ place, width, fit, children }: CardBodyProps) {
  const look = popupCardLook(useTheme().foreground);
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
          // Above its box the card hangs from its bottom edge, so a short card never leaves a gap.
          ...(place.above ? { bottom: place.bottom } : { top: place.top }),
          width,
          ...(fit ? { maxHeight: place.height } : { height: place.height }),
          borderCurve: 'continuous',
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.18)',
          transformOrigin: popupOrigin(place.above, I18nManager.isRTL),
        },
        grow,
      ]}
    >
      {children}
      {/* Drawn over the card, not as its own border, so the edge never takes room from the rows. */}
      <View
        pointerEvents="none"
        className={`absolute inset-0 rounded-popup ${look.edgeClass}`}
        style={{ borderCurve: 'continuous' }}
      />
    </Animated.View>
  );
}
