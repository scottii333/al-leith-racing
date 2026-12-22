import { useEffect, useState } from 'react';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useBiometricName } from '@/hooks/use-biometric-name';
import { useTranslation } from '@/i18n';
import { takeFaceIdQuestion, turnOnBiometricUnlockHere } from '@/lib/auth';

/** Asks "Use Face ID next time?" once after a password sign-in, when the members' area opens (decision 0084). */
export function FaceIdQuestion({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const { name } = useBiometricName();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    void takeFaceIdQuestion().then((ask) => (ask ? setOpen(true) : onDone()));
    // The question is taken once, when the members' area opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <ConfirmDialog
      visible={open}
      title={t('settings.faceIdNext', { type: name })}
      cancelLabel={t('settings.notNow')}
      confirmLabel={t('settings.turnOn')}
      onCancel={() => {
        setOpen(false);
        onDone();
      }}
      onConfirm={() => {
        setOpen(false);
        void turnOnBiometricUnlockHere(t('settings.faceIdPrompt')).finally(onDone);
      }}
    />
  );
}
