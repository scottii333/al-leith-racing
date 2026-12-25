import { type QueryClient, useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { horseBody, LISTS_OF_A_HORSE, readHorse, type ServerHorse } from '@/lib/api/horses';
import { callApi } from '@/lib/api/our-api';
import { type SaveProblem, saveProblemFor } from '@/lib/api/save-problem';
import type { CheckedHorse } from '@/lib/data/horse-input';

/** How Edit horse ended, in words the form turns into a message. */
export type EditHorseResult = 'saved' | 'duplicate' | SaveProblem;

/** How it ended and, once saved, the horse as our server keeps it, with the link it made. */
export type EditedHorse = { result: EditHorseResult; horse?: ServerHorse };

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/**
 * Asks our server to change one horse; the whole horse is sent, so a box left empty clears it. The
 * server checks every box again and that the caller added the horse (rule R9).
 */
export async function editHorse(
  id: string,
  horse: CheckedHorse,
  call: Call = callApi,
): Promise<EditedHorse> {
  const answer = await call(`/horses/${encodeURIComponent(id)}`, { patch: horseBody(horse) });
  if (answer.ok) return { result: 'saved', horse: readHorse(answer.data) };
  // A taken name is a 409, and so is a new name for a horse with wins, which the form checks first.
  return { result: answer.problem === 'conflict' ? 'duplicate' : saveProblemFor(answer) };
}

/**
 * Shows the saved horse at once, so the page of a new link finds it even when asking again fails.
 * Then the horses, races and updates are asked again, as all three show its name.
 */
export function showEditedHorse(client: QueryClient, horse: ServerHorse | undefined): void {
  if (horse) {
    client.setQueriesData<ServerHorse[]>({ queryKey: ['horses'] }, (saved) =>
      saved?.map((one) => (one.id === horse.id ? horse : one)),
    );
  }
  LISTS_OF_A_HORSE.forEach((list) => void client.invalidateQueries({ queryKey: [list] }));
}

/** Edit a horse, then show it as our server keeps it. */
export function useEditHorse() {
  const client = useQueryClient();
  return async (id: string, horse: CheckedHorse): Promise<EditedHorse> => {
    const edited = await editHorse(id, horse);
    if (edited.result !== 'signed-out') showEditedHorse(client, edited.horse);
    return edited;
  };
}
