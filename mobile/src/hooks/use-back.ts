import { type Href, useNavigation, useRouter } from 'expo-router';

/** The Welcome screen's route: it sits under any page the app opened straight onto (root anchor). */
const WELCOME = 'index';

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
