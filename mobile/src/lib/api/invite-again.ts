import { useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiProblem, ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';

/** Why an invite was not sent again. Signed in: the person already chose a password and needs none. */
export type InviteAgainProblem =
  'signed-in' | 'not-found' | 'signed-out' | 'refused' | 'network' | 'unavailable';
export type InviteAgainResult = 'sent' | InviteAgainProblem;

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

const PROBLEMS: Record<ApiProblem, InviteAgainProblem> = {
  conflict: 'signed-in',
  'not-found': 'not-found',
  'signed-out': 'signed-out',
  refused: 'refused',
  network: 'network',
  'no-pass': 'network',
  unavailable: 'unavailable',
};

/**
 * Asks our API to email an invited member a new temporary password (rule R14). The server checks
 * again that the caller is the system admin, sends at most one a minute and writes the admin record.
 */
export async function inviteAgain(id: string, call: Call = callApi): Promise<InviteAgainResult> {
  const answer = await call(`/members/${encodeURIComponent(id)}/invite`, { post: {} });
  return answer.ok ? 'sent' : PROBLEMS[answer.problem];
}

/** The saved lists to ask again: the record has a new line, and a refusal may mean the account changed. */
export function listsAfterInviteAgain(result: InviteAgainResult): readonly string[] {
  return result === 'signed-out' ? [] : ['members', 'admin-record'];
}

/** Send the invite again, then ask for the lists that may have changed. */
export function useInviteAgain() {
  const client = useQueryClient();
  return async (id: string): Promise<InviteAgainResult> => {
    const result = await inviteAgain(id);
    for (const list of listsAfterInviteAgain(result))
      void client.invalidateQueries({ queryKey: [list] });
    return result;
  };
}
