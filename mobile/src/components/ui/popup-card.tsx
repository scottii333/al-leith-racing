import { type ReactNode, useRef, useState } from 'react';
import { I18nManager, Keyboard, Modal, Pressable, View, type ViewInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type WheelAnchor, wheelPlacement } from '@/components/ui/wheel-placement';
import { spacing } from '@/constants/theme';
import { useTranslation } from '@/i18n';

type PopupCardProps = {
  /** Where the box that opened the card is on the screen. */
  anchor: WheelAnchor;
  /** The card's size; it is made shorter, never moved over the box, when there is no room. */
  width: number;
  height: number;
  onClose: () => void;
  children: ReactNode;
};

/**
 * The one floating card for every choice, year, time and date popup. It sits under the box that
 * opened it, or above when there is no room, and nothing is dimmed (rule R30).
 */
export function PopupCard({ anchor, width, height, onClose, children }: PopupCardProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const rootRef = useRef<ViewInstance>(null);
  // The window's own size and corner, so a sheet that sits lower than the screen cannot shift the card.
  const [frame, setFrame] = useState<WheelAnchor>();
  const place =
    frame &&
    wheelPlacement({
      anchor: { ...anchor, x: anchor.x - frame.x, y: anchor.y - frame.y },
      screen: frame,
      topInset: insets.top,
      bottomInset: Math.max(insets.bottom, Keyboard.metrics()?.height ?? 0),
      cardHeight: height,
      cardWidth: width,
      gap: spacing.sm,
      rightToLeft: I18nManager.isRTL,
    });

  return (
    <Modal
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        ref={rootRef}
        collapsable={false}
        className="flex-1"
        accessibilityViewIsModal
        onAccessibilityEscape={onClose}
        onLayout={() =>
          rootRef.current?.measureInWindow((x, y, w, h) => setFrame({ x, y, width: w, height: h }))
        }
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          className="absolute inset-0"
          onPress={onClose}
          testID="popup-backdrop"
        />
        {place ? (
          <View
            className="absolute overflow-hidden rounded-popup bg-surface"
            style={{
              start: place.start,
              top: place.top,
              width,
              height: place.height,
              borderCurve: 'continuous',
              boxShadow: '0 10px 40px rgba(0, 0, 0, 0.18)',
            }}
          >
            {children}
          </View>
        ) : null}
      </View>
    </Modal>
  );
}
