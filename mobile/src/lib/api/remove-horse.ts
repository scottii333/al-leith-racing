import { useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { LISTS_OF_A_HORSE } from '@/lib/api/horses';
import { callApi } from '@/lib/api/our-api';
import { type SaveProblem, saveProblemFor } from '@/lib/api/save-problem';

/** How Remove horse ended: removed (or already gone), or the reason it was not. */
export type RemoveHorseResult = 'removed' | SaveProblem;

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/**
 * Asks our server to remove one horse. The server checks again that the caller added it, and keeps
 * it hidden, with its races and updates, so the system admin can bring it back (rule R9).
 */
export async function removeHorse(id: string, call: Call = callApi): Promise<RemoveHorseResult> {
  const answer = await call(`/horses/${encodeURIComponent(id)}`, { remove: true });
  // Not found means it is already gone, for example removed on another phone: the same end.
  if (answer.ok || answer.problem === 'not-found') return 'removed';
  return saveProblemFor(answer.problem);
}

/**
 * Remove a horse, then ask for the horses, races and updates again. A failed answer counts too,
 * since a lost answer may hide a removal that went through.
 */
export function useRemoveHorse() {
  const client = useQueryClient();
  return async (id: string): Promise<RemoveHorseResult> => {
    const result = await removeHorse(id);
    if (result !== 'signed-out') {
      LISTS_OF_A_HORSE.forEach((list) => void client.invalidateQueries({ queryKey: [list] }));
    }
    return result;
  };
}
