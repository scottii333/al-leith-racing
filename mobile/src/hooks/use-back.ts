import { type Href, useNavigation, useRouter } from 'expo-router';

import { createOpenLock } from '@/hooks/use-open-screen';

/** The Welcome screen's route: it sits under any page the app opened straight onto (root anchor). */
const WELCOME = 'index';

/** How long other taps on Back or Close are ignored: longer than a double tap, shorter than a real next tap. */
export const BACK_LOCK_MS = 500;

// One lock for every Back, Close and Cancel button, because the second tap often lands on the same
// button of the page under the one that just left.
const claimBack = createOpenLock(() => performance.now(), BACK_LOCK_MS);

/**
 * What a Back, Close or Cancel button does, so a quick double tap goes back once. Only for buttons:
 * Android's own Back and the swipe never pass through here.
 */
export function backOnce(go: () => void): () => void {
  return () => {
    if (claimBack()) go();
  };
}

type StackState = { index: number; routes: readonly { name: string }[] };

/**
 * True when a real page sits under this one in its own stack. Welcome does not count: it is only
 * the app's front door, put there when a link opened the page.
 */
export function hasPageBehind(state: StackState | undefined): boolean {
  if (!state || state.index < 1) return false;
  return state.routes[state.index - 1]?.name !== WELCOME;
}

/**
 * Back for a page: returns to the page under it in the same stack, otherwise puts `parent` in its
 * place. Never `router.canGoBack()`, which is also true when only another tab is behind.
 */
export function useBack(parent: Href): () => void {
  const router = useRouter();
  const navigation = useNavigation();
  return () => {
    if (hasPageBehind(navigation.getState())) router.back();
    else router.replace(parent);
  };
}
