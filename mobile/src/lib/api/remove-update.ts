import { useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { type SaveProblem, saveProblemFor } from '@/lib/api/save-problem';

/** How Remove update ended: removed (or already gone), or the reason it was not. */
export type RemoveUpdateResult = 'removed' | SaveProblem;

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/**
 * Asks our server to remove one of the trainer's own updates. The server checks again that it is
 * the caller's own, and keeps it hidden so the system admin can bring it back.
 */
export async function removeUpdate(id: string, call: Call = callApi): Promise<RemoveUpdateResult> {
  const answer = await call(`/updates/${encodeURIComponent(id)}`, { remove: true });
  // Not found means it is already gone, for example removed on another phone: the same end.
  if (answer.ok || answer.problem === 'not-found') return 'removed';
  return saveProblemFor(answer.problem);
}

/**
 * Remove an update, then ask for the lists again. A failed answer counts too, since a lost answer
 * may hide a removal that went through.
 */
export function useRemoveUpdate() {
  const client = useQueryClient();
  return async (id: string): Promise<RemoveUpdateResult> => {
    const result = await removeUpdate(id);
    if (result !== 'signed-out') void client.invalidateQueries({ queryKey: ['updates'] });
    return result;
  };
}
