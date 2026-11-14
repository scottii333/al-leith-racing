import { useState } from 'react';
import {
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { coverPassed } from '@/lib/cover-passed';

/**
 * Follows a page's scroll and says when its top photo or cover has gone behind the top bar.
 * The answer changes only when that line is crossed, so scrolling does not redraw the screen.
 */
export function useCoverPassed(coverHeight: number, barHeight: number) {
  const [passed, setPassed] = useState(false);
  const offset = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler((event) => {
    offset.value = event.contentOffset.y;
  });

  useAnimatedReaction(
    () => coverPassed(offset.value, coverHeight, barHeight),
    (now, before) => {
      if (now !== before) scheduleOnRN(setPassed, now);
    },
  );

  return { passed, onScroll };
}
