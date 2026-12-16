import { useFocusEffect, useScrollToTop } from 'expo-router';
import { createContext, type ReactNode, useCallback, useContext, useRef } from 'react';
import type { ScrollViewInstance } from 'react-native';
import {
  type SharedValue,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';

import { nextShrink } from '@/components/navigation/shrink-on-scroll';

/** 1 while the bottom menu is small, 0 while it is full size. */
const ShrinkContext = createContext<SharedValue<number> | null>(null);

/** Lets the main pages of the tabs tell their bottom menu to shrink (the public menu and the members' menu). */
export function TabBarShrinkProvider({ children }: { children: ReactNode }) {
  const shrunk = useSharedValue(0);
  return <ShrinkContext value={shrunk}>{children}</ShrinkContext>;
}

export function useTabBarShrink(): SharedValue<number> | null {
  return useContext(ShrinkContext);
}

/** Shrinks the menu while scrolling down; outside the tabs, or when told not to, it does nothing. */
function useShrinkOnScroll(shrinks: boolean) {
  const shrunk = useTabBarShrink();
  const anchorY = useSharedValue(0);
  return useAnimatedScrollHandler({
    onScroll: (event) => {
      if (!shrunk || !shrinks) return;
      const next = nextShrink(
        { shrunk: shrunk.get() === 1, anchorY: anchorY.get() },
        event.contentOffset.y,
      );
      anchorY.set(next.anchorY);
      shrunk.set(next.shrunk ? 1 : 0);
    },
  });
}

/** Anything the chosen tab can scroll back to the top: a scroll view or a list. */
type Scrollable = NonNullable<Parameters<typeof useScrollToTop>[0]['current']>;

/**
 * For a tab's main page: the menu shrinks while it scrolls down, and tapping the chosen tab again
 * scrolls back to the top. `shrinks: false` keeps the menu full size, for the same page opened inside a tab.
 */
export function useTabPageScroll<T extends Scrollable = ScrollViewInstance>(shrinks = true) {
  const ref = useRef<T>(null);
  useScrollToTop(ref);
  const shrunk = useTabBarShrink();
  // A page opened from here starts with the full menu, since only the main pages shrink it.
  useFocusEffect(useCallback(() => () => shrunk?.set(0), [shrunk]));
  return { ref, onScroll: useShrinkOnScroll(shrinks) };
}
