import { useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import {
  type DeleteAccountAnswer,
  deleteAnswerFor,
  removeAfterPassword,
} from '@/lib/auth/delete-account';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/**
 * True when the answer does not tell whether the account is gone: it was lost on the way, or it was a
 * 404, which a retry gets but also a server that does not know this address yet.
 */
const unsure = (sent: ApiAnswer) =>
  !sent.ok && (sent.problem === 'not-found' || sent.problem === 'network');

/**
 * Deletes a member's account for good after the system admin types their own password (decision
 * 0117). When unsure it asks our server for the account, so it never says deleted by guessing.
 */
export async function deleteMember(
  id: string,
  password: string,
  call: Call = callApi,
): Promise<DeleteAccountAnswer> {
  const member = `/members/${encodeURIComponent(id)}`;
  const attempt = await removeAfterPassword(`${member}/account`, password);
  if ('answer' in attempt) return attempt.answer;
  const answer = deleteAnswerFor(attempt.sent);
  if (!unsure(attempt.sent)) return answer;
  const now = await call(member);
  if (now.ok) return answer;
  return now.problem === 'not-found' ? 'deleted' : deleteAnswerFor(now);
}

/** Asks our server again for everything on screen: a member's posts, horses and likes are in most lists. */
export function useReloadAll() {
  const client = useQueryClient();
  return () => void client.invalidateQueries();
}
