import { GlassView } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { popupCardLook } from '@/components/ui/popup-card-look';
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
 * Liquid Glass on iOS 26 or newer, a solid card elsewhere. The caller gives it a full-size parent.
 */
export function PopupSurface({ place, width, onClose, children }: PopupSurfaceProps) {
  const { t } = useTranslation();
  const glass = useLiquidGlass();
  const look = popupCardLook(glass, useTheme().foreground);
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
        <View
          className={`absolute overflow-hidden rounded-popup ${look.cardClass}`}
          style={{
            start: place.start,
            top: place.top,
            width,
            height: place.height,
            borderCurve: 'continuous',
            boxShadow: '0 10px 40px rgba(0, 0, 0, 0.18)',
          }}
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
        </View>
      ) : null}
    </>
  );
}
