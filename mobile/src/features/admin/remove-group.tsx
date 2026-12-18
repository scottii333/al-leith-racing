import { useRef } from 'react';
import { Alert } from 'react-native';

import { SAVE_PROBLEM_WORDS } from '@/components/ui/save-problem-text';
import { SettingsGroup, SettingsRow } from '@/features/settings/settings-rows';
import { type MessageKey, useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';
import { type RemoveMemberResult, useRemoveMember } from '@/lib/api/remove-member';
import { useSession } from '@/lib/session';
import { showToast } from '@/lib/toast';

import { mayChange } from './member-list';

// One line for every answer that is not a removal, so a new answer cannot be left without words.
// A missing account is one that is already removed, as the page was just loaded from our server.
const PROBLEM_WORDS: Record<Exclude<RemoveMemberResult, 'removed'>, MessageKey> = {
  ...SAVE_PROBLEM_WORDS,
  'not-found': 'admin.detail.alreadyGone',
};

/** Remove access, asked first, then saved on our server; never on the admin's own account. */
export function RemoveGroup({ member }: { member: Account }) {
  const { t } = useTranslation();
  const session = useSession();
  const removeMember = useRemoveMember();
  const removing = useRef(false);
  if (!mayChange(member, session)) return null;
  const name = member.fullName;

  const remove = async () => {
    // A second tap while the first is on its way would ask our server twice.
    if (removing.current) return;
    removing.current = true;
    const result = await removeMember(member.id);
    removing.current = false;
    if (result === 'removed') return showToast(t('adminReports.done.accessRemoved'));
    Alert.alert(t('admin.detail.cantRemove'), t(PROBLEM_WORDS[result]));
  };

  const confirm = () =>
    Alert.alert(t('admin.detail.removeTitle', { name }), t('admin.detail.removeText', { name }), [
      { text: t('admin.cancel'), style: 'cancel' },
      { text: t('admin.detail.remove'), style: 'destructive', onPress: () => void remove() },
    ]);
  return (
    <SettingsGroup>
      <SettingsRow
        label={t('admin.detail.remove')}
        icon="user-minus"
        kind="action"
        danger
        onPress={confirm}
      />
    </SettingsGroup>
  );
}
