import { useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { horseBody, LISTS_OF_A_HORSE } from '@/lib/api/horses';
import { callApi } from '@/lib/api/our-api';
import { type SaveProblem, saveProblemFor } from '@/lib/api/save-problem';
import type { CheckedHorse } from '@/lib/data/horse-input';

/** How Edit horse ended, in words the form turns into a message. */
export type EditHorseResult = 'saved' | 'duplicate' | SaveProblem;

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/**
 * Asks our server to change one horse; the whole horse is sent, so a box left empty clears it. The
 * server checks every box again and that the caller added the horse (rule R9).
 */
export async function editHorse(
  id: string,
  horse: CheckedHorse,
  call: Call = callApi,
): Promise<EditHorseResult> {
  const answer = await call(`/horses/${encodeURIComponent(id)}`, { patch: horseBody(horse) });
  if (answer.ok) return 'saved';
  // A taken name is a 409, and so is a new name for a horse with wins, which the form checks first.
  return answer.problem === 'conflict' ? 'duplicate' : saveProblemFor(answer.problem);
}

/**
 * Edit a horse, then ask for the horses, races and updates again, so they show its new name. The
 * horses are awaited, so the page of a horse with a new link finds it when it opens.
 */
export function useEditHorse() {
  const client = useQueryClient();
  return async (id: string, horse: CheckedHorse): Promise<EditHorseResult> => {
    const result = await editHorse(id, horse);
    if (result === 'signed-out') return result;
    const [horses, ...others] = LISTS_OF_A_HORSE;
    others.forEach((list) => void client.invalidateQueries({ queryKey: [list] }));
    await client.invalidateQueries({ queryKey: [horses] });
    return result;
  };
}
