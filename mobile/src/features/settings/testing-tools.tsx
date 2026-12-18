import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';

import { SettingsGroup, SettingsRow } from './settings-rows';

/** Tools for checking the app on a phone, shown in development builds only (decision 0046). */
export function TestingTools() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  return (
    <SettingsGroup title={t('settings.testing')}>
      <SettingsRow
        label={t('settings.testNotifications')}
        icon="bell-ringing"
        onPress={() => openScreen('/members/test-notifications')}
      />
    </SettingsGroup>
  );
}
