import { I18nManager } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import { ReduceMotion, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import {
  dragOffset,
  pillOffset,
  tabAtFinger,
  toTranslateX,
} from '@/components/navigation/pill-offset';
import { GLIDE, PILL_WIDTH, type PillMotion } from '@/components/navigation/sliding-pill';

/** How long a finger rests on the menu before the highlight lifts and follows it. */
const HOLD_MS = 250;
/** Stiff, so the highlight keeps up with the finger without jumping. */
const FOLLOW = { damping: 26, stiffness: 520, mass: 0.6, reduceMotion: ReduceMotion.System };
const LIFT = { damping: 16, stiffness: 260, reduceMotion: ReduceMotion.System };

type MenuDrag = {
  motion: PillMotion;
  count: number;
  width: number;
  enabled: boolean;
  /** Called with the tab under the finger when it lets go; -1 when the drag was interrupted. */
  onRelease: (index: number) => void;
};

/**
 * Press and hold the menu, then slide: the highlight follows the finger and letting go opens the tab
 * under it, like the iPhone's own glass menu. A quick tap never starts it, so tapping works as before.
 */
export function useMenuDrag({ motion, count, width, enabled, onRelease }: MenuDrag) {
  const rtl = I18nManager.isRTL;
  const { x, lift } = motion;

  const follow = (fingerX: number) => {
    'worklet';
    x.set(withSpring(toTranslateX(dragOffset(fingerX, width, PILL_WIDTH, rtl), rtl), FOLLOW));
  };

  return usePanGesture({
    enabled,
    activateAfterLongPress: HOLD_MS,
    onActivate: (event) => {
      'worklet';
      lift.set(withSpring(1, LIFT));
      follow(event.x);
    },
    onUpdate: (event) => {
      'worklet';
      follow(event.x);
    },
    onDeactivate: (event) => {
      'worklet';
      const index = event.canceled ? -1 : tabAtFinger(event.x, count, width, rtl);
      const target = pillOffset(index, count, width, PILL_WIDTH);
      // It lands on the tab under the finger at once; the menu then opens it, or sends it back.
      if (target !== null) x.set(withSpring(toTranslateX(target, rtl), GLIDE));
      scheduleOnRN(onRelease, index);
    },
    onFinalize: () => {
      'worklet';
      lift.set(withSpring(0, LIFT));
    },
  });
}
