/** What a screen shows for something asked from our server (decision 0064). */
export type LoadState = 'ready' | 'shimmer' | 'problem' | 'quiet';

type Loading = {
  /** True once an answer is saved, even an old one. */
  loaded: boolean;
  /** True while the shimmer must show: from `useSlowWait`. */
  slow: boolean;
  /** True when the last try failed. */
  failed: boolean;
};

/**
 * Picks one of the four: the shimmer while it must show, the content once loaded, the problem when
 * nothing could load, and nothing at all for the first 0.3 seconds of a wait.
 */
export function loadState({ loaded, slow, failed }: Loading): LoadState {
  if (slow) return 'shimmer';
  if (loaded) return 'ready';
  return failed ? 'problem' : 'quiet';
}

/** A thing from our server that a screen draws: where it stands, and how to ask again. */
export type Loadable = { state: LoadState; retry: () => unknown };
