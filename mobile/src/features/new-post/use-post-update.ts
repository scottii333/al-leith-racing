import { useState } from 'react';

import { useTranslation } from '@/i18n';
import type { SaveProblem } from '@/lib/api/save-problem';
import { type Draft, usePostUpdateAndRefresh } from '@/lib/post-update';
import { showToast } from '@/lib/toast';

/** Why posting stopped: a file did not reach storage, or the reason our server gave. */
export type PostProblem = SaveProblem | 'upload-failed';

/**
 * Posts the update and, once it is made, closes the page. A failure keeps
 * everything the member chose, so Post can simply be tried again.
 */
export function usePostUpdate(onPosted: () => void) {
  const send = usePostUpdateAndRefresh();
  const { t } = useTranslation();
  const [problem, setProblem] = useState<PostProblem>();

  const post = async (draft: Draft) => {
    setProblem(undefined);
    const result = await send(draft);
    if (typeof result === 'string') {
      setProblem(result);
      return;
    }
    showToast(t('newPost.posted'));
    onPosted();
  };

  return { problem, post, clearProblem: () => setProblem(undefined) };
}
