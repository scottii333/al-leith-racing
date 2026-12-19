import { bellNumber } from '@/features/notifications/bell-number';
import { SettingsGroup, SettingsRow } from '@/features/settings/settings-rows';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';
import { useOpenReportCount } from '@/lib/api/admin-reports';
import { isSystemAdmin, useSession } from '@/lib/session';

/** The admin's tools at the top of Account; nobody else sees them. */
export function AdminGroup() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  if (!isSystemAdmin(useSession())) return null;
  return (
    <SettingsGroup title={t('admin.group')}>
      <SettingsRow
        label={t('admin.members')}
        icon="users-three"
        onPress={() => openScreen('/members/admin-members')}
      />
      <ReportsRow onPress={() => openScreen('/members/admin-reports')} />
      <SettingsRow
        label={t('adminContent.title')}
        icon="newspaper"
        onPress={() => openScreen('/members/admin-content')}
      />
      <SettingsRow
        label={t('admin.record')}
        icon="file-text"
        onPress={() => openScreen('/members/admin-record')}
      />
    </SettingsGroup>
  );
}

/** Reports, with the red number of open ones; no number when none are open or it is not known yet. */
function ReportsRow({ onPress }: { onPress: () => void }) {
  const { t, language } = useTranslation();
  const figures = bellNumber(useOpenReportCount(), language);
  const spoken = figures ? t('adminReports.openCount', { count: figures }) : undefined;
  return (
    <SettingsRow
      label={t('admin.reports')}
      icon="flag"
      badge={figures && spoken ? { figures, spoken } : undefined}
      onPress={onPress}
    />
  );
}
