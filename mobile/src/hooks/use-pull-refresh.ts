import { useState } from 'react';

/** Holds the pull-down spinner until the reload ends, and lets it go even when the reload fails. */
export async function runPull(
  reload: () => Promise<unknown>,
  setPulled: (pulled: boolean) => void,
): Promise<void> {
  setPulled(true);
  try {
    await reload();
  } finally {
    setPulled(false);
  }
}

/**
 * The pull-down spinner for a screen that reads our server: give `pulled` and `refresh` to a
 * `RefreshControl`. A failed reload keeps what is on screen, and the screen shows its short note.
 */
export function usePullRefresh(reload: () => Promise<unknown>) {
  const [pulled, setPulled] = useState(false);
  return { pulled, refresh: () => void runPull(reload, setPulled) };
}
