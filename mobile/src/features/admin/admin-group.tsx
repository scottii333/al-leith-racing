import { useRouter } from 'expo-router';

import { SettingsGroup, SettingsRow } from '@/features/settings/settings-rows';
import { useTranslation } from '@/i18n';
import { isSystemAdmin, useSession } from '@/lib/session';

/** The admin's two tools at the top of Account; nobody else sees them. */
export function AdminGroup() {
  const { t } = useTranslation();
  const router = useRouter();
  if (!isSystemAdmin(useSession())) return null;
  return (
    <SettingsGroup title={t('admin.group')}>
      <SettingsRow
        label={t('admin.members')}
        sub={t('admin.membersSub')}
        icon="users-three"
        onPress={() => router.push('/members/admin-members')}
      />
      <SettingsRow
        label={t('admin.record')}
        sub={t('admin.recordSub')}
        icon="file-text"
        onPress={() => router.push('/members/admin-record')}
      />
    </SettingsGroup>
  );
}
