import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import { useBiometricName } from '@/hooks/use-biometric-name';
import { useTranslation } from '@/i18n';
import {
  biometricUnlockIsOn,
  turnOffBiometricUnlockHere,
  turnOnBiometricUnlockHere,
} from '@/lib/auth';

/**
 * The Face ID or fingerprint switch in Settings (decision 0013). It turns on only after one
 * successful scan, so nobody is locked out by a switch that does not work on their phone.
 */
export function useFaceIdSwitch() {
  const { t } = useTranslation();
  const { name, kind } = useBiometricName();
  const [on, setOn] = useState(false);

  // Read again each time the page is shown, since the question can turn it on elsewhere.
  useFocusEffect(
    useCallback(() => {
      let current = true;
      void biometricUnlockIsOn().then((value) => current && setOn(value));
      return () => {
        current = false;
      };
    }, []),
  );

  const change = useCallback(
    async (next: boolean) => {
      if (!next) {
        setOn(false);
        await turnOffBiometricUnlockHere();
        return;
      }
      const result = await turnOnBiometricUnlockHere(t('settings.faceIdPrompt'));
      setOn(result === 'on');
      if (result === 'not-set-up') {
        Alert.alert(t('settings.faceIdNotSetUp', { type: name }), undefined, [
          { text: t('settings.faceIdOk') },
        ]);
      }
    },
    [t, name],
  );

  return { on, kind, name, change: (next: boolean) => void change(next) };
}
