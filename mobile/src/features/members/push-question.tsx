import { useEffect, useState } from 'react';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useTranslation } from '@/i18n';
import { registerPhoneForPush, takePushQuestionFor } from '@/lib/notifications/push';
import { useSession } from '@/lib/session';

/** Asks "Get notifications?" once per person after sign-in, before the phone's own question, so that one is not wasted. */
export function PushQuestion({ ready }: { ready: boolean }) {
  const { t } = useTranslation();
  const userId = useSession()?.userId;
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!ready || !userId) return;
    void takePushQuestionFor(userId).then((ask) => ask && setOpen(true));
  }, [ready, userId]);

  return (
    <ConfirmDialog
      visible={open}
      title={t('notifications.pushQuestion')}
      cancelLabel={t('settings.notNow')}
      confirmLabel={t('settings.turnOn')}
      onCancel={() => setOpen(false)}
      onConfirm={() => {
        setOpen(false);
        void registerPhoneForPush(true, true);
      }}
    />
  );
}
