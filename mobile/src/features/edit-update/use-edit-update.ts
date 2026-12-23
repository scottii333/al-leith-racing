import { Alert } from 'react-native';

import { problemWords } from '@/features/new-post/problem-words';
import { useTranslation } from '@/i18n';
import { type EditDraft, useEditUpdateAndRefresh } from '@/lib/edit-update';
import { showToast } from '@/lib/toast';

/**
 * Saves the edit and, once it is kept, closes the page with a toast. A failure says so in an
 * alert and keeps everything the trainer chose, so Save can simply be tried again.
 */
export function useSaveEdit(id: string) {
  const send = useEditUpdateAndRefresh();
  const { t } = useTranslation();

  return async (draft: EditDraft, onSaved: () => void) => {
    const result = await send(id, draft);
    if (result === 'saved') {
      showToast(t('editUpdate.saved'));
      onSaved();
      return;
    }
    const words = problemWords(result);
    Alert.alert(t('editUpdate.saveFailed'), words ? t(words) : undefined, [
      { text: t('newPost.ok') },
    ]);
  };
}
