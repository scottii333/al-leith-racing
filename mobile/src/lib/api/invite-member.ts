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
