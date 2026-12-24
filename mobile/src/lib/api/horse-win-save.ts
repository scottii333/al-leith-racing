import { useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { HORSE_WINS_LISTS } from '@/lib/api/horse-wins';
import { callApi } from '@/lib/api/our-api';
import { uuid } from '@/lib/api/read';
import { type SaveProblem, saveProblemFor } from '@/lib/api/save-problem';
import type { CheckedWin } from '@/lib/data/horse-win-input';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** How Add a win or Edit win ended, in words the form turns into a message. */
export type SaveWinResult = 'saved' | 'duplicate' | 'not-found' | SaveProblem;

/** How Remove win ended: removed (or already gone), or the reason it was not. */
export type RemoveWinResult = 'removed' | SaveProblem;

function resultOf(answer: ApiAnswer): SaveWinResult {
  if (answer.ok) return 'saved';
  // The same race on the same day, or a horse with 200 wins already: our server answers both with a 409.
  if (answer.problem === 'conflict') return 'duplicate';
  return answer.problem === 'not-found' ? 'not-found' : saveProblemFor(answer);
}

/**
 * Asks our server to add a win to a horse's Record. The server checks every box again and that the
 * caller is the trainer who added the horse (rule R28).
 */
export async function addWin(
  horseId: string,
  win: CheckedWin,
  call: Call = callApi,
): Promise<SaveWinResult> {
  if (!uuid(horseId)) return 'not-found';
  return resultOf(await call(`/horses/${horseId}/wins`, { post: win }));
}

/** Asks our server to change one win; the whole win is sent, so a box left empty clears it. */
export async function editWin(
  id: string,
  win: CheckedWin,
  call: Call = callApi,
): Promise<SaveWinResult> {
  if (!uuid(id)) return 'not-found';
  return resultOf(await call(`/horse-wins/${id}`, { patch: win }));
}

/** Asks our server to remove one win. It is hidden, not erased, so the system admin can bring it back. */
export async function removeWin(id: string, call: Call = callApi): Promise<RemoveWinResult> {
  if (!uuid(id)) return 'removed';
  const answer = await call(`/horse-wins/${id}`, { remove: true });
  // Not found means it is already gone, for example removed on another phone: the same end.
  if (answer.ok || answer.problem === 'not-found') return 'removed';
  return saveProblemFor(answer);
}

/**
 * True when the Record must be asked again: after any answer but a refusal that changed nothing. A
 * lost answer counts, since the win may have been kept on its way back.
 */
export function refreshesRecord(result: SaveWinResult | RemoveWinResult): boolean {
  return result !== 'signed-out' && result !== 'refused' && result !== 'words';
}

function useRecordRefresh() {
  const client = useQueryClient();
  return (result: SaveWinResult | RemoveWinResult) => {
    if (refreshesRecord(result)) {
      void client.invalidateQueries({ queryKey: [HORSE_WINS_LISTS] });
    }
  };
}

/** Add a win, then ask again for the Record, so it shows what our server keeps. */
export function useAddWin() {
  const refresh = useRecordRefresh();
  return async (horseId: string, win: CheckedWin): Promise<SaveWinResult> => {
    const result = await addWin(horseId, win);
    refresh(result);
    return result;
  };
}

/** Edit a win, then ask again for the Record. */
export function useEditWin() {
  const refresh = useRecordRefresh();
  return async (id: string, win: CheckedWin): Promise<SaveWinResult> => {
    const result = await editWin(id, win);
    refresh(result);
    return result;
  };
}

/** Remove a win, then ask again for the Record. */
export function useRemoveWin() {
  const refresh = useRecordRefresh();
  return async (id: string): Promise<RemoveWinResult> => {
    const result = await removeWin(id);
    refresh(result);
    return result;
  };
}
