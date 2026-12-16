import { useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { type SaveProblem, saveProblemFor } from '@/lib/api/save-problem';

/** How Remove race ended: removed (or already gone), or the reason it was not. */
export type RemoveRaceResult = 'removed' | SaveProblem;

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/**
 * Asks our server to remove one of the trainer's own races. The server checks again that the race
 * is the caller's own, and keeps it hidden so the system admin can bring it back.
 */
export async function removeRace(id: string, call: Call = callApi): Promise<RemoveRaceResult> {
  const answer = await call(`/race-entries/${encodeURIComponent(id)}`, { remove: true });
  // Not found means it is already gone, for example removed on another phone: the same end.
  if (answer.ok || answer.problem === 'not-found') return 'removed';
  return saveProblemFor(answer.problem);
}

/**
 * Remove a race, then ask for the races again. A failed answer counts too, since a lost answer may
 * hide a removal that went through.
 */
export function useRemoveRace() {
  const client = useQueryClient();
  return async (id: string): Promise<RemoveRaceResult> => {
    const result = await removeRace(id);
    if (result !== 'signed-out') void client.invalidateQueries({ queryKey: ['races'] });
    return result;
  };
}
