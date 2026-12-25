import { useRef } from 'react';

import { SettingsGroup, SettingsRow } from '@/features/settings/settings-rows';
import { useTranslation } from '@/i18n';
import { useInviteAgain } from '@/lib/api/invite-again';
import type { Account } from '@/lib/api/members';
import { runOnce } from '@/lib/run-once';
import { useSession } from '@/lib/session';

import { askInviteAgain } from './invite-again';
import { mayInviteAgain } from './member-list';

/** Send invite again, asked first; only for someone who was invited and has not signed in yet. */
export function InviteAgainGroup({ member }: { member: Account }) {
  const { t } = useTranslation();
  const session = useSession();
  const inviteAgain = useInviteAgain();
  const busy = useRef(false);
  if (!mayInviteAgain(member, session)) return null;
  return (
    <SettingsGroup>
      <SettingsRow
        label={t('admin.inviteAgain.send')}
        icon="send"
        kind="action"
        onPress={() => void runOnce(busy, () => askInviteAgain(t, member, inviteAgain))}
      />
    </SettingsGroup>
  );
}
