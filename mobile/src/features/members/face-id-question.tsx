import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useTranslation } from '@/i18n';
import { takeFaceIdQuestion, turnOnBiometricUnlockHere } from '@/lib/auth';

/** Asks "Use Face ID next time?" once after a password sign-in, when the members' area opens (decision 0084). */
export function FaceIdQuestion() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    void takeFaceIdQuestion().then((ask) => ask && setOpen(true));
  }, []);

  return (
    <ConfirmDialog
      visible={open}
      title={t(Platform.OS === 'ios' ? 'settings.faceIdNext' : 'settings.faceIdNextAndroid')}
      cancelLabel={t('settings.notNow')}
      confirmLabel={t('settings.turnOn')}
      onCancel={() => setOpen(false)}
      onConfirm={() => {
        setOpen(false);
        void turnOnBiometricUnlockHere(t('settings.faceIdPrompt'));
      }}
    />
  );
}
