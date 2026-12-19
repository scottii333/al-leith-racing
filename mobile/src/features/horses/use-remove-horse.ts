import { useRef } from 'react';
import { Alert } from 'react-native';

import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { useBack } from '@/hooks/use-back';
import { useTranslation } from '@/i18n';
import { useRemoveHorse } from '@/lib/api/remove-horse';
import { runOnce } from '@/lib/run-once';
import { showToast } from '@/lib/toast';

/** The Horses list, named with its tab, so Back lands in Horses and not in the Updates tab. */
export const HORSES_TAB = '/members/(horses)/horses';

/**
 * Asks "Remove this horse?" and, on Remove, removes it: back to the Horses list with a toast when
 * it went through, our server's reason in an alert when it did not.
 */
export function useConfirmRemoveHorse(id: string) {
  const { t } = useTranslation();
  const removeHorse = useRemoveHorse();
  const back = useBack(HORSES_TAB);
  const removing = useRef(false);

  const remove = async () => {
    // A second tap while the first is on its way would ask our server twice.
    const result = await runOnce(removing, () => removeHorse(id));
    if (result === undefined) return;
    if (result === 'removed') {
      back();
      showToast(t('horseActions.removed'));
      return;
    }
    Alert.alert(t('horseActions.cantRemove'), t(SAVE_PROBLEM_WORDS[result]));
  };

  return () =>
    Alert.alert(t('horseActions.removeTitle'), t('horseActions.removeText'), [
      { text: t('trainerRaces.form.cancel'), style: 'cancel' },
      { text: t('trainerRaces.form.remove'), style: 'destructive', onPress: () => void remove() },
    ]);
}
