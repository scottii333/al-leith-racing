import { useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { type SaveProblem, saveProblemFor } from '@/lib/api/save-problem';

/**
 * How Remove access ended: removed, no account to remove (it may already be removed), or the
 * reason it was not.
 */
export type RemoveMemberResult = 'removed' | 'not-found' | SaveProblem;

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/**
 * Asks our API to remove an account's access (rule R14). The server checks again that the caller
 * is the system admin and the account may change, and writes the admin record.
 */
export async function removeMember(id: string, call: Call = callApi): Promise<RemoveMemberResult> {
  const answer = await call(`/members/${encodeURIComponent(id)}`, { remove: true });
  if (answer.ok) return 'removed';
  return answer.problem === 'not-found' ? 'not-found' : saveProblemFor(answer.problem);
}

/**
 * The saved lists a removal changes: the accounts and reports (which show "Removed"), the trainer
 * accounts (which drop it) and the admin record. A failed answer counts too: a lost answer may hide
 * a removal that went through.
 */
export function listsAfterRemoval(result: RemoveMemberResult): readonly string[] {
  return result === 'signed-out' ? [] : ['members', 'trainer-accounts', 'reports', 'admin-record'];
}

/** Remove access, then ask for every list that shows the account again. */
export function useRemoveMember() {
  const client = useQueryClient();
  return async (id: string): Promise<RemoveMemberResult> => {
    const result = await removeMember(id);
    for (const list of listsAfterRemoval(result))
      void client.invalidateQueries({ queryKey: [list] });
    return result;
  };
}
