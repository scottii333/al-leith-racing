import type { ApiAnswer, ApiProblem, ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import type { TeamKey } from '@/lib/data/team';

/** What the system admin sends to invite someone (rules R2 and R14). */
export type InviteDetails =
  | { role: 'owner'; fullName: string; email: string }
  | { role: 'trainer'; trainer: TeamKey; fullName: string; email: string };

/** How an invite ended, in words the Invite screen turns into a message. */
export type InviteResult =
  'sent' | 'taken' | 'trainer-unknown' | 'signed-out' | 'refused' | 'network' | 'unavailable';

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

/** Our server knows each trainer by its own id, so the app asks for it by the team's key first. */
async function trainerIdFor(
  call: Call,
  key: TeamKey,
): Promise<{ id: string } | { result: InviteResult }> {
  const answer = await call(`/trainers/${encodeURIComponent(key)}`);
  if (!answer.ok) {
    return {
      result: answer.problem === 'not-found' ? 'trainer-unknown' : resultFor(answer.problem),
    };
  }
  const id = (answer.data as { id?: unknown } | null)?.id;
  return typeof id === 'string' && id ? { id } : { result: 'unavailable' };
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
  let post: Record<string, string> = { role, fullName, email };
  if (details.role === 'trainer') {
    const trainer = await trainerIdFor(call, details.trainer);
    if ('result' in trainer) return trainer.result;
    post = { ...post, trainerId: trainer.id };
  }
  const answer = await call('/members', { post });
  return answer.ok ? 'sent' : resultFor(answer.problem);
}
