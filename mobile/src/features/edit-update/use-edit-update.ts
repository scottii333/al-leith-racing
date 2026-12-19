import { Alert } from 'react-native';

import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { useTranslation } from '@/i18n';
import { type EditDraft, useEditUpdateAndRefresh } from '@/lib/edit-update';
import { showToast } from '@/lib/toast';

/**
 * Saves the edit and, once it is kept, closes the page with a toast. A failure says so in an
 * alert and keeps everything the trainer chose, so Save can simply be tried again.
 */
export function useSaveEdit(id: string, onSaved: () => void) {
  const send = useEditUpdateAndRefresh();
  const { t } = useTranslation();

  return async (draft: EditDraft) => {
    const result = await send(id, draft);
    if (result === 'saved') {
      showToast(t('editUpdate.saved'));
      onSaved();
      return;
    }
    const reason = result === 'upload-failed' ? undefined : t(SAVE_PROBLEM_WORDS[result]);
    Alert.alert(t('editUpdate.saveFailed'), reason, [{ text: t('newPost.ok') }]);
  };
}
