import { type ReactNode, useEffect, useRef, useState } from 'react';
import { I18nManager, Keyboard, Modal, View, type ViewInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePopupHost } from '@/components/ui/popup-host';
import { PopupSurface } from '@/components/ui/popup-surface';
import { type WheelAnchor, wheelPlacement } from '@/components/ui/wheel-placement';
import { spacing } from '@/constants/theme';

type PopupCardProps = {
  /** Where the box that opened the card is: on the screen, or in its `PopupHost` when it has one. */
  anchor: WheelAnchor;
  /** The card's size; it is made shorter, never moved over the box, when there is no room. */
  width: number;
  height: number;
  onClose: () => void;
  children: ReactNode;
};

/**
 * The one floating card for every choice, year, time and date popup, under its box or above when
 * there is no room (rule R30). Inside a `PopupHost` it is drawn in the sheet itself; without one it
 * is a window of its own over the whole screen.
 */
export function PopupCard(props: PopupCardProps) {
  const host = usePopupHost();
  return host ? <HostedCard {...props} /> : <WindowCard {...props} />;
}

function placementInput(props: PopupCardProps, screen: { width: number; height: number }) {
  return {
    anchor: props.anchor,
    screen,
    cardHeight: props.height,
    cardWidth: props.width,
    gap: spacing.sm,
    rightToLeft: I18nManager.isRTL,
  };
}

/** Drawn inside the host's own layer, so the box and the card share one set of coordinates. */
function HostedCard(props: PopupCardProps) {
  const { width, onClose, children } = props;
  const host = usePopupHost();
  const insets = useSafeAreaInsets();
  const size = host?.size;
  const place =
    size &&
    wheelPlacement({
      ...placementInput(props, size),
      topInset: insets.top,
      bottomInset: Math.max(insets.bottom, Keyboard.metrics()?.height ?? 0),
    });
  const show = host?.show;
  const hide = host?.hide;

  // The card lives in the host's layer, so each render hands the host the card as it is now.
  useEffect(() =>
    show?.({
      onClose,
      element: (
        <View accessibilityViewIsModal onAccessibilityEscape={onClose} className="absolute inset-0">
          <PopupSurface place={place} width={width} onClose={onClose}>
            {children}
          </PopupSurface>
        </View>
      ),
    }),
  );
  useEffect(() => hide, [hide]);
  return null;
}

/** A window of its own, for a full-screen page where nothing is offset. */
function WindowCard(props: PopupCardProps) {
  const { width, onClose, children } = props;
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const rootRef = useRef<ViewInstance>(null);
  // The window's own size and corner, so a window that sits lower than the screen cannot shift the card.
  const [frame, setFrame] = useState<WheelAnchor>();
  const place =
    frame &&
    wheelPlacement({
      ...placementInput(props, frame),
      anchor: { ...props.anchor, x: props.anchor.x - frame.x, y: props.anchor.y - frame.y },
      topInset: insets.top,
      bottomInset: Math.max(insets.bottom, Keyboard.metrics()?.height ?? 0),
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
        <PopupSurface place={place} width={width} onClose={onClose}>
          {children}
        </PopupSurface>
      </View>
    </Modal>
  );
}
