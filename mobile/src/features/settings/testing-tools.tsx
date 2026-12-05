import { useRouter } from 'expo-router';

import { useTranslation } from '@/i18n';

import { SettingsGroup, SettingsRow } from './settings-rows';

/** Tools for checking the app on a phone, shown in development builds only (decision 0046). */
export function TestingTools() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <SettingsGroup title={t('settings.testing')}>
      <SettingsRow
        label={t('settings.testNotifications')}
        sub={t('settings.testNotificationsSub')}
        icon={{ ios: 'bell.badge', android: 'notifications_active' }}
        onPress={() => router.push('/members/test-notifications')}
      />
    </SettingsGroup>
  );
}
