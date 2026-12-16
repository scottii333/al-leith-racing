import { useSlowWait } from '@/hooks/use-slow-wait';
import { loadState } from '@/lib/api/load-state';
import { useTrainerAccounts } from '@/lib/api/trainer-accounts';

/** The trainer accounts and where they stand (decision 0064), for the Trainers row and tab. */
export function useTrainerList() {
  const server = useTrainerAccounts();
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.trainers !== undefined, slow, failed: server.failed });
  return { ...server, state };
}
