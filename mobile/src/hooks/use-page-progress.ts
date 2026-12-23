import { useState } from 'react';
import { I18nManager } from 'react-native';
import {
  type SharedValue,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { pageAt, scrolledFromStart } from '@/lib/page-at';

type PageProgress = {
  /** The page as a fraction while it moves (1.4 = 40% of the way from page 2 to page 3). */
  progress: SharedValue<number>;
  /** The nearest whole page. Changes as soon as a swipe passes halfway, not when it stops. */
  index: number;
  onScroll: ReturnType<typeof useAnimatedScrollHandler>;
};

/**
 * Follows a sideways list while the finger moves, so its page lines can follow too.
 * `step` is the width of one page, including the gap between pages.
 */
export function usePageProgress(step: number, count: number): PageProgress {
  const [index, setIndex] = useState(0);
  const progress = useSharedValue(0);
  const rightToLeft = I18nManager.isRTL;

  const onScroll = useAnimatedScrollHandler((event) => {
    progress.value = step > 0 ? scrolledFromStart(event, rightToLeft) / step : 0;
  });

  useAnimatedReaction(
    () => pageAt(progress.value * step, step, count),
    (now, before) => {
      if (now !== before) scheduleOnRN(setIndex, now);
    },
  );

  return { progress, index, onScroll };
}
