import { type QueryClient, useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiProblem, ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import {
  type DeleteAccountAnswer,
  deleteAnswerFor,
  removeAfterPassword,
} from '@/lib/auth/delete-account';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

// The account may be gone after each of these: a lost answer, a server that failed after deleting, or
// a 404, which a retry gets but also a server that does not know this address yet.
const UNSURE: readonly ApiProblem[] = ['network', 'unavailable', 'not-found'];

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
  const { sent } = attempt;
  const answer = deleteAnswerFor(sent);
  if (sent.ok || !UNSURE.includes(sent.problem)) return answer;
  const now = await call(member);
  if (now.ok) return answer;
  return now.problem === 'not-found' ? 'deleted' : deleteAnswerFor(now);
}

/**
 * Takes a deleted person out of what this phone saved: their row in the lists of people, and every
 * page not on screen now, which may show their posts, horses, comments or likes.
 */
export function forgetMember(client: QueryClient, id: string): void {
  for (const list of ['members', 'trainer-accounts'])
    client.setQueriesData<unknown>({ queryKey: [list] }, (saved: unknown) =>
      Array.isArray(saved) ? saved.filter((person: { id: string }) => person.id !== id) : saved,
    );
  client.removeQueries({ type: 'inactive' });
}

/** What the phone does with its saved lists after a deletion: forget the person, and ask our server again. */
export function useSavedLists() {
  const client = useQueryClient();
  return {
    forget: (id: string) => forgetMember(client, id),
    reload: () => void client.invalidateQueries(),
  };
}
