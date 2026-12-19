import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { saveProblemFor, type SaveProblem } from '@/lib/api/save-problem';
import type { Feeling } from '@/lib/data/update-feelings';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/** One file of the edited update: one it already holds, or one just sent to storage. */
export type EditedFile = { id: string } | { key: string; seconds?: number };

/** The whole update as it should be kept: what is left out of it is taken away (decision 0085). */
export type UpdateEdit = {
  horseId: string | null;
  feeling: Feeling | null;
  description: string | null;
  /** Every file it should end with, in order: one to five. */
  media: EditedFile[];
};

/** Saves the edit. Our server checks again that the update is the trainer's own and that each new file arrived. */
export async function saveUpdateEdit(
  id: string,
  edit: UpdateEdit,
  call: Call,
): Promise<'saved' | SaveProblem> {
  const answer = await call(`/updates/${encodeURIComponent(id)}`, { patch: edit });
  return answer.ok ? 'saved' : saveProblemFor(answer.problem);
}
