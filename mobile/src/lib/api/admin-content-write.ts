import { useQueryClient } from '@tanstack/react-query';

import type { ApiAnswer, ApiRequest } from '@/lib/api/client';
import { callApi } from '@/lib/api/our-api';
import { type SaveProblem, saveProblemFor } from '@/lib/api/save-problem';
import { CONTENT_KEY } from '@/lib/content/use-content';

type Call = (path: string, request?: ApiRequest) => Promise<ApiAnswer>;

/**
 * The reasons our server refuses a content change on purpose, by the `errorCode` of its 409, 400 and 503
 * (contract: backend/docs/content-api.md, section 9). Each has its own short words.
 */
export const CONTENT_REFUSALS = [
  'name_taken',
  'win_exists',
  'horse_in_use',
  'horse_hidden',
  'order_mismatch',
  'alt_required',
  'limit_reached',
  'reference_not_found',
  'translation_not_configured',
  'translation_failed',
] as const;
export type ContentRefusal = (typeof CONTENT_REFUSALS)[number];

/** Why a content change was not kept: someone else changed it first, it is gone, a rule, or the usual save problems. */
export type ContentProblem = SaveProblem | 'conflict' | 'not-found' | ContentRefusal;

/** How a content change ended: the saved answer, or the reason it was not kept. */
export type ContentWrite = { ok: true; data: unknown } | { ok: false; problem: ContentProblem };

/** Turns a refused answer into the reason a form explains; a code we do not know reads as a plain refusal. */
export function contentProblemFor(answer: Extract<ApiAnswer, { ok: false }>): ContentProblem {
  if (answer.code === 'version_conflict') return 'conflict';
  const rule = CONTENT_REFUSALS.find((known) => known === answer.code);
  if (rule) return rule;
  return answer.problem === 'not-found' ? 'not-found' : saveProblemFor(answer.problem);
}

/**
 * Sends one content change (a save, hide, restore, reorder or photo) and says how it ended. The
 * server checks again who may do it, every box, and the version, and writes the admin record.
 */
export async function writeContent(
  path: string,
  request: ApiRequest,
  call: Call = callApi,
): Promise<ContentWrite> {
  const answer = await call(path, request);
  return answer.ok
    ? { ok: true, data: answer.data }
    : { ok: false, problem: contentProblemFor(answer) };
}

/** What shows the change after it: the admin's own lists and forms, and the public screens. Not when signed out. */
export function listsAfterContentWrite(result: ContentWrite): readonly (readonly string[])[] {
  if (!result.ok && result.problem === 'signed-out') return [];
  return [['admin-content'], CONTENT_KEY];
}

/** Send a content change, then ask for every list that shows it again, so the admin sees the public screens change at once (R32). */
export function useContentWrite() {
  const client = useQueryClient();
  return async (path: string, request: ApiRequest): Promise<ContentWrite> => {
    const result = await writeContent(path, request);
    // A lost answer may hide a saved change, so every outcome but a sign-out asks again.
    for (const queryKey of listsAfterContentWrite(result))
      void client.invalidateQueries({ queryKey: [...queryKey] });
    return result;
  };
}
