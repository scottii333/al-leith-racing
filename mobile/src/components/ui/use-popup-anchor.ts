import { useCallback, useRef, useState } from 'react';
import type { ViewInstance } from 'react-native';

import type { WheelAnchor } from '@/components/ui/wheel-placement';

/**
 * Finds where the box that opens a popup is on the screen when it is tapped, so the popup card
 * can sit right under it (rule R30). Put `boxRef` on the box's wrapper, with `collapsable={false}`.
 */
export function usePopupAnchor() {
  const boxRef = useRef<ViewInstance>(null);
  const [anchor, setAnchor] = useState<WheelAnchor>();

  const open = useCallback(() => {
    boxRef.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));
  }, []);
  const close = useCallback(() => setAnchor(undefined), []);

  return { boxRef, anchor, open, close };
}
