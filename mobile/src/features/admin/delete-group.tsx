import { SettingsGroup, SettingsRow } from '@/features/settings/settings-rows';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';
import { useSession } from '@/lib/session';

import { mayDelete } from './member-list';

/** Delete account, on a page of its own because it is final; never on the admin's own account. */
export function DeleteGroup({ member }: { member: Account }) {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  if (!mayDelete(member, useSession())) return null;
  return (
    <SettingsGroup>
      <SettingsRow
        label={t('deleteAccount.title')}
        icon="trash"
        danger
        onPress={() => openScreen(`/members/admin-delete/${member.id}`)}
      />
    </SettingsGroup>
  );
}
