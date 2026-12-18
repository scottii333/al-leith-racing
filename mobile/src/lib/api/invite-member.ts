import { useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiProblem, ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';

/**
 * What the system admin sends to invite someone (rules R2 and R14). An account stands on its own,
 * not linked to the public Team page (decision 0063).
 */
export type InviteDetails = { role: 'owner' | 'trainer'; fullName: string; email: string };

/** How an invite ended, in words the Invite screen turns into a message. */
export type InviteResult = 'sent' | 'taken' | 'signed-out' | 'refused' | 'network' | 'unavailable';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

function resultFor(problem: ApiProblem): InviteResult {
  switch (problem) {
    case 'conflict':
      return 'taken';
    case 'signed-out':
      return 'signed-out';
    case 'network':
    case 'no-pass':
      return 'network';
    case 'unavailable':
      return 'unavailable';
    default:
      return 'refused';
  }
}

/**
 * Asks our API to invite someone. The server checks again that the caller is the system admin,
 * has Cognito make the account and email the invite, and writes the admin record (decision 0060).
 */
export async function inviteMember(
  details: InviteDetails,
  call: Call = callApi,
): Promise<InviteResult> {
  const { role, fullName, email } = details;
  const answer = await call('/members', { post: { role, fullName, email } });
  return answer.ok ? 'sent' : resultFor(answer.problem);
}

/**
 * True when the Members list must be asked again after an invite. "Taken", a lost connection and a
 * busy server count too: an earlier try may have made the account while its answer was lost.
 */
export function refreshesMembers(result: InviteResult): boolean {
  return (
    result === 'sent' || result === 'taken' || result === 'network' || result === 'unavailable'
  );
}

/** The saved lists an invite changes: the Members list, the trainer accounts for an invited trainer, and the admin record. */
export function listsAfterInvite(result: InviteResult): readonly string[] {
  return refreshesMembers(result) ? ['members', 'trainer-accounts', 'admin-record'] : [];
}

/** Invite, then ask for those lists again, so the new person shows as our server keeps them. */
export function useInviteMember() {
  const client = useQueryClient();
  return async (details: InviteDetails): Promise<InviteResult> => {
    const result = await inviteMember(details);
    for (const list of listsAfterInvite(result))
      void client.invalidateQueries({ queryKey: [list] });
    return result;
  };
}
