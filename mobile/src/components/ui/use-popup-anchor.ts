import { useCallback, useRef, useState } from 'react';
import { Platform, type ViewInstance } from 'react-native';
import { KeyboardController } from 'react-native-keyboard-controller';

import { usePopupHost } from '@/components/ui/popup-host';
import { hostRelative, type WheelAnchor } from '@/components/ui/wheel-placement';

/**
 * Finds where the box that opens a popup is when it is tapped (rule R30). Put `boxRef` on the box's
 * wrapper with `collapsable={false}`; inside a `PopupHost` it is measured from the host's corner.
 */
export function usePopupAnchor() {
  const boxRef = useRef<ViewInstance>(null);
  const host = usePopupHost();
  const [anchor, setAnchor] = useState<WheelAnchor>();

  const measureNow = useCallback(() => {
    const box = boxRef.current;
    const hostView = host?.ref.current;
    const measure = (corner: { x: number; y: number }) =>
      box?.measureInWindow((x, y, width, height) =>
        setAnchor(hostRelative({ x, y, width, height }, corner)),
      );
    if (hostView) hostView.measureInWindow((x, y) => measure({ x, y }));
    else measure({ x: 0, y: 0 });
  }, [host]);
  const open = useCallback(() => {
    if (Platform.OS !== 'android' || !KeyboardController.isVisible()) return measureNow();
    // The popup closes Android's keyboard and the form then slides back, so the box is measured after that.
    void KeyboardController.dismiss().then(() => requestAnimationFrame(measureNow));
  }, [measureNow]);
  const close = useCallback(() => setAnchor(undefined), []);

  return { boxRef, anchor, open, close };
}
