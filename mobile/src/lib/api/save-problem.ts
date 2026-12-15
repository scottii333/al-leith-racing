import type { ApiProblem } from '@/lib/api/client';

/** Why our server did not keep something, in words a form turns into a message. */
export type SaveProblem = 'signed-out' | 'refused' | 'network' | 'unavailable';

/** Turns our API's problem into the one a form explains. A pass that could not be renewed reads as no connection. */
export function saveProblemFor(problem: ApiProblem): SaveProblem {
  switch (problem) {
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
