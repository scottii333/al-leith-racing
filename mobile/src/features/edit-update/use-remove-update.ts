import { useRef } from 'react';
import { Alert } from 'react-native';

import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { useTranslation } from '@/i18n';
import { useRemoveUpdate } from '@/lib/api/remove-update';
import { runOnce } from '@/lib/run-once';
import { showToast } from '@/lib/toast';

/**
 * Asks "Remove this update?" and, on Remove, removes it: a toast and a fresh feed when it went
 * through, our server's reason in an alert when it did not.
 */
export function useConfirmRemoveUpdate(id: string) {
  const { t } = useTranslation();
  const removeUpdate = useRemoveUpdate();
  const removing = useRef(false);

  const remove = async () => {
    // A second tap while the first is on its way would ask our server twice (rule R26).
    const result = await runOnce(removing, () => removeUpdate(id));
    if (result === undefined) return;
    if (result === 'removed') {
      showToast(t('editUpdate.removed'));
      return;
    }
    Alert.alert(t('editUpdate.cantRemove'), t(SAVE_PROBLEM_WORDS[result]));
  };

  return () =>
    Alert.alert(t('editUpdate.removeTitle'), t('comments.deleteText'), [
      { text: t('newPost.cancel'), style: 'cancel' },
      { text: t('editUpdate.remove'), style: 'destructive', onPress: () => void remove() },
    ]);
}
