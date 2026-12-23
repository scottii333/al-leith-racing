import { usePreventRemove, useRouter } from 'expo-router';
import { useState } from 'react';

import { useClosePage } from '@/hooks/use-close-page';
import { type MessageKey, useTranslation } from '@/i18n';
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
  /** What the toast says after a good save; "Horse saved" style by default, "Horse added" for an Add form. A function is asked once the save has ended. */
  saved?: MessageKey | (() => MessageKey);
};

/**
 * What every content editor does around its Save: it asks before leaving with unsaved changes,
 * keeps the form and says why when the server did not keep it, and after a save goes back with a
 * short "saved" toast (decision 0071). The lists load again inside `useContentWrite`.
 */
export function useContentSave({ kind, dirty, save, saved }: UseContentSave) {
  const { t } = useTranslation();
  const router = useRouter();
  const close = useClosePage('admin-content');
  const [problem, setProblem] = useState<ContentProblem>();
  const [leaving, setLeaving] = useState(false);
  const allowLeaving = usePreventRemove(dirty && !leaving, ({ repeat }) =>
    askDiscard(t, () => {
      setLeaving(true);
      repeat();
    }),
  );

  // Also for a hide or restore, which leaves the form without asking about unsaved changes.
  const finish = (words: MessageKey) => {
    setLeaving(true);
    allowLeaving();
    close();
    showToast(t(words));
  };

  // Returns the saving, so Save shows its spinner and ignores taps until it ends.
  const submit = async () => {
    setProblem(undefined);
    const result = await save();
    if (!result) return;
    if (!result.ok) return setProblem(result.problem);
    const words = typeof saved === 'function' ? saved() : saved;
    finish(words ?? `adminContent.saved.${kind}`);
  };

  return {
    problem,
    submit,
    finish,
    /** For a change made before Save (such as a photo's description) that our server refused. */
    showProblem: setProblem,
    cancel: () => router.back(),
    clearProblem: () => setProblem(undefined),
  };
}
