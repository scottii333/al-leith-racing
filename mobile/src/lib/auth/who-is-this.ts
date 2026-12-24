import type { ApiAnswer, ApiProblem } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import type { SessionProblem } from '@/lib/auth';

/** Asks `GET /me`; a first 401 is asked once more, since a clock slip or a deploy can cause one alone. */
export async function askWhoThisIs(): Promise<ApiAnswer> {
  const first = await callApi('/me');
  return !first.ok && first.problem === 'signed-out' ? callApi('/me') : first;
}

/** Why `GET /me` gave no account: only a missing account or a pass refused twice means no access. */
export function sessionProblemFor(problem: ApiProblem): SessionProblem {
  if (problem === 'not-found' || problem === 'signed-out') return 'no-access';
  // No internet, or a pass that could not be renewed offline: try again later.
  if (problem === 'network' || problem === 'no-pass') return 'network';
  // A busy server, a gateway refusal or a bad request says nothing about this person's access.
  return 'unavailable';
}
