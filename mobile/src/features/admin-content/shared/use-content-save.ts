import { usePreventRemove, useRouter } from 'expo-router';
import { useState } from 'react';

import { useTranslation } from '@/i18n';
import type { ContentProblem, ContentWrite } from '@/lib/api/admin-content-write';
import { showToast } from '@/lib/toast';

import { askDiscard } from './content-asks';
import type { ContentKind } from './content-kind';

type UseContentSave = {
  kind: ContentKind;
  /** True once something was typed or chosen; leaving then asks first and Save works. */
  dirty: boolean;
  /**
   * Checks the boxes and sends the change (`useContentWrite`). Gives nothing when a box has a
   * problem of its own, which the screen already shows under that box.
   */
  save: () => Promise<ContentWrite | undefined>;
};

/**
 * What every content editor does around its Save: it asks before leaving with unsaved changes,
 * keeps the form and says why when the server did not keep it, and after a save goes back with a
 * short "saved" toast (decision 0071). The lists load again inside `useContentWrite`.
 */
export function useContentSave({ kind, dirty, save }: UseContentSave) {
  const { t } = useTranslation();
  const router = useRouter();
  const [problem, setProblem] = useState<ContentProblem>();
  const [leaving, setLeaving] = useState(false);
  const allowLeaving = usePreventRemove(dirty && !leaving, ({ repeat }) =>
    askDiscard(t, () => {
      setLeaving(true);
      repeat();
    }),
  );

  // Returns the saving, so Save shows its spinner and ignores taps until it ends.
  const submit = async () => {
    setProblem(undefined);
    const result = await save();
    if (!result) return;
    if (!result.ok) return setProblem(result.problem);
    setLeaving(true);
    allowLeaving();
    router.back();
    showToast(t(`adminContent.saved.${kind}`));
  };

  return {
    problem,
    submit,
    cancel: () => router.back(),
    clearProblem: () => setProblem(undefined),
  };
}
