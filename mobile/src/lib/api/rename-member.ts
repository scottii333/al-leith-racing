import { useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { type SaveProblem, saveProblemFor } from '@/lib/api/save-problem';

/** How a name correction ended: saved, the account is gone, or the reason it was not saved. */
export type RenameResult = 'saved' | 'not-found' | SaveProblem;

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/**
 * Asks our API to correct a member's name (rule R13). The server checks again that the caller is
 * the system admin and the account may change, and writes the admin record.
 */
export async function renameMember(
  id: string,
  fullName: string,
  call: Call = callApi,
): Promise<RenameResult> {
  const answer = await call(`/members/${encodeURIComponent(id)}/name`, { patch: { fullName } });
  if (answer.ok) return 'saved';
  return answer.problem === 'not-found' ? 'not-found' : saveProblemFor(answer.problem);
}

/**
 * The saved lists that show the name: the Members list and page, the trainer accounts, the updates and the admin record.
 * A failed answer counts too: a lost answer may hide a saved name, and a refusal may mean the account changed.
 */
export function listsAfterRename(result: RenameResult): readonly string[] {
  return result === 'signed-out' ? [] : ['members', 'trainer-accounts', 'updates', 'admin-record'];
}

/** Correct a name, then ask for every list that shows it again. */
export function useRenameMember() {
  const client = useQueryClient();
  return async (id: string, fullName: string): Promise<RenameResult> => {
    const result = await renameMember(id, fullName);
    for (const list of listsAfterRename(result))
      void client.invalidateQueries({ queryKey: [list] });
    return result;
  };
}
