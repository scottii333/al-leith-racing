import { useState } from 'react';

import { startRefreshing } from '@/lib/refreshing';

/** What a screen needs for the pull-down: the spinner, what to do on a pull, and the failed note. */
export type PullDown = {
  pulled: boolean;
  onRefresh: () => void;
  /** The last ask of our server failed, so the screen shows its short note. */
  failed: boolean;
};

/** A quick answer would hide the spinner before anyone sees it, so it shows at least this long. */
const SPINNER_MIN_MS = 700;

/** Holds the pull-down spinner until the reload ends, and lets it go even when the reload fails. Never throws. */
export async function runPull(
  reload: () => Promise<unknown>,
  setPulled: (pulled: boolean) => void,
  minMs: number = SPINNER_MIN_MS,
): Promise<void> {
  setPulled(true);
  const endRefreshing = startRefreshing();
  const shownLongEnough = new Promise((resolve) => setTimeout(resolve, minMs));
  try {
    await reload();
  } catch {
    // The screen already shows the failure through `failed`, so nothing is thrown from a pull.
  }
  await shownLongEnough;
  setPulled(false);
  endRefreshing();
}

/** Asks every list of a page again at once, and ends when the slowest has answered, even if one fails. */
export function reloadTogether(
  reloads: readonly (() => Promise<unknown>)[],
): () => Promise<unknown> {
  return () => Promise.allSettled(reloads.map((reload) => reload()));
}

/**
 * The pull-down for a screen that reads our server: hand the result to a page's `refreshControl`
 * (see `pullDownControl`). A failed reload keeps what is on screen and shows the short note.
 */
export function usePullRefresh(reload: () => Promise<unknown>, failed: boolean): PullDown {
  const [pulled, setPulled] = useState(false);
  return { pulled, onRefresh: () => void runPull(reload, setPulled), failed };
}
