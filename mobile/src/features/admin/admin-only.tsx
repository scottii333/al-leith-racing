import type { ReactNode } from 'react';

import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { useTranslation } from '@/i18n';
import { isSystemAdmin, useSession } from '@/lib/session';

/**
 * Shows the admin pages to the system admin only; anyone else who follows a link sees "not found".
 * Display only: our server refuses the admin's actions to anyone else as well (rule R14).
 */
export function AdminOnly({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  if (!isSystemAdmin(useSession())) {
    return (
      <ScreenPlaceholder
        title={t('admin.members')}
        message={t('admin.notFound')}
        back={{ label: t('admin.back'), fallback: '/members/(account)/account' }}
      />
    );
  }
  return <>{children}</>;
}
