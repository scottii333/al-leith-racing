import { useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiProblem, ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';

/** How a name correction ended, in words the Correct name sheet turns into a message. */
export type RenameResult =
  'saved' | 'not-found' | 'refused' | 'signed-out' | 'network' | 'unavailable';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

function resultFor(problem: ApiProblem): RenameResult {
  switch (problem) {
    case 'not-found':
    case 'signed-out':
    case 'network':
    case 'unavailable':
      return problem;
    case 'no-pass':
      return 'network';
    default:
      return 'refused';
  }
}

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
  return answer.ok ? 'saved' : resultFor(answer.problem);
}

/**
 * Correct a name, then ask for the Members list and the member's page again. A failed answer counts
 * too: a lost answer may hide a saved name, and a refusal may mean the account changed meanwhile.
 */
export function useRenameMember() {
  const client = useQueryClient();
  return async (id: string, fullName: string): Promise<RenameResult> => {
    const result = await renameMember(id, fullName);
    if (result !== 'signed-out') void client.invalidateQueries({ queryKey: ['members'] });
    return result;
  };
}
