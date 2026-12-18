import { type PullDown, usePullRefresh } from '@/hooks/use-pull-refresh';

/** One list a profile reads from our server: what it holds, whether its last ask failed, and how to ask again. */
export type ProfileSource = {
  data: unknown;
  failed: boolean;
  reload: () => Promise<unknown>;
};

/**
 * True when an ask failed but the page still shows what it had, the only time the short note fits.
 * A list that never loaded shows its own problem in its tab instead.
 */
export function keptButFailed(sources: readonly ProfileSource[]): boolean {
  return sources.some((source) => source.failed && source.data !== undefined);
}

/** One pull-down for a profile: it asks for the updates and the horses again together. */
export function useProfilePull(updates: ProfileSource, horses: ProfileSource): PullDown {
  return usePullRefresh(
    () => Promise.all([updates.reload(), horses.reload()]),
    keptButFailed([updates, horses]),
  );
}
