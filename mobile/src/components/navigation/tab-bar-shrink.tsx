import { useScrollToTop } from 'expo-router';
import { createContext, type ReactNode, useContext, useRef } from 'react';
import type { ScrollViewInstance } from 'react-native';
import {
  type SharedValue,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';

import { nextShrink } from '@/components/navigation/shrink-on-scroll';

/** 1 while the public menu is small, 0 while it is full size. */
const ShrinkContext = createContext<SharedValue<number> | null>(null);

/** Lets the pages of the public tabs tell their menu to shrink; only the public tabs have one. */
export function TabBarShrinkProvider({ children }: { children: ReactNode }) {
  const shrunk = useSharedValue(0);
  return <ShrinkContext value={shrunk}>{children}</ShrinkContext>;
}

export function useTabBarShrink(): SharedValue<number> | null {
  return useContext(ShrinkContext);
}

/** Shrinks the menu while scrolling down; outside the public tabs it does nothing. */
function useShrinkOnScroll() {
  const shrunk = useTabBarShrink();
  const anchorY = useSharedValue(0);
  return useAnimatedScrollHandler({
    onScroll: (event) => {
      if (!shrunk) return;
      const next = nextShrink(
        { shrunk: shrunk.get() === 1, anchorY: anchorY.get() },
        event.contentOffset.y,
      );
      anchorY.set(next.anchorY);
      shrunk.set(next.shrunk ? 1 : 0);
    },
  });
}

/**
 * For a public tab's page: the menu shrinks while it scrolls down, and tapping the chosen tab again
 * scrolls back to the top, as the system menu did.
 */
export function useTabPageScroll() {
  const ref = useRef<ScrollViewInstance>(null);
  useScrollToTop(ref);
  return { ref, onScroll: useShrinkOnScroll() };
}
