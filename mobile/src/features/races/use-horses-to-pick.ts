import { useSlowWait } from '@/hooks/use-slow-wait';
import { type ServerHorse, useOwnHorses } from '@/lib/api/horses';
import { type Loadable, loadState } from '@/lib/api/load-state';

/** One empty list for every render, so the picker does not see a new list each time. */
const NO_HORSES: readonly ServerHorse[] = [];

/** The trainer's own horses for the race form's picker (Add and Edit), and where they stand. */
export function useHorsesToPick(): { horses: readonly ServerHorse[]; load: Loadable } {
  const own = useOwnHorses();
  const slow = useSlowWait(own.waiting);
  const state = loadState({ loaded: own.horses !== undefined, slow, failed: own.failed });
  return { horses: own.horses ?? NO_HORSES, load: { state, retry: own.reload } };
}
