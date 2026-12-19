import { useEffect } from 'react';
import { Alert, Platform } from 'react-native';

import { useTranslation } from '@/i18n';
import { takeFaceIdQuestion, turnOnBiometricUnlockHere } from '@/lib/auth';

/** Asks "Use Face ID next time?" once after a password sign-in, when the members' area is ready (decision 0084). */
export function useFaceIdQuestion(ready: boolean) {
  const { t } = useTranslation();
  useEffect(() => {
    if (!ready) return;
    void takeFaceIdQuestion().then((ask) => {
      if (!ask) return;
      Alert.alert(
        t(Platform.OS === 'ios' ? 'settings.faceIdNext' : 'settings.faceIdNextAndroid'),
        undefined,
        [
          { text: t('settings.notNow'), style: 'cancel' },
          {
            text: t('settings.turnOn'),
            onPress: () => void turnOnBiometricUnlockHere(t('settings.faceIdPrompt')),
          },
        ],
      );
    });
  }, [ready, t]);
}
