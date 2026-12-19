import { useRef } from 'react';
import { Alert } from 'react-native';

import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { useTranslation } from '@/i18n';
import { useRemoveWin } from '@/lib/api/horse-win-save';
import { showToast } from '@/lib/toast';

/**
 * Asks "Remove this win?" and, on Remove, removes it: a toast and a fresh Record when it went
 * through, our server's reason in an alert when it did not.
 */
export function useConfirmRemoveWin() {
  const { t } = useTranslation();
  const removeWin = useRemoveWin();
  const removing = useRef(false);

  const remove = async (id: string) => {
    // A second tap while the first is on its way would ask our server twice.
    if (removing.current) return;
    removing.current = true;
    const result = await removeWin(id);
    removing.current = false;
    if (result === 'removed') {
      showToast(t('horseWins.removed'));
      return;
    }
    Alert.alert(t('horseWins.cantRemove'), t(SAVE_PROBLEM_WORDS[result]));
  };

  return (id: string) =>
    Alert.alert(t('horseWins.removeTitle'), t('comments.deleteText'), [
      { text: t('horseWins.form.cancel'), style: 'cancel' },
      { text: t('trainerRaces.form.remove'), style: 'destructive', onPress: () => void remove(id) },
    ]);
}
