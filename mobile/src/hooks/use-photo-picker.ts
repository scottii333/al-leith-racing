import { Alert } from 'react-native';

import { usePressOnce } from '@/hooks/use-press-once';
import { useTranslation } from '@/i18n';
import { type PickedPhoto, pickPhoto } from '@/lib/pick-photo';

/**
 * Opens the phone's photo picker, cropped to `aspect`. A problem (too big, wrong type, cannot open)
 * is explained, never ignored; the picker only opens once, even if the button is tapped twice.
 */
export function usePhotoPicker(aspect: [number, number], onPicked: (photo: PickedPhoto) => void) {
  const { t } = useTranslation();
  const choose = async () => {
    try {
      const result = await pickPhoto(aspect);
      if (!result) return;
      if (result.ok) onPicked(result.photo);
      else Alert.alert(t(`photo.${result.problem}`));
    } catch {
      Alert.alert(t('photo.pickFailed'));
    }
  };
  return usePressOnce(choose).press;
}
