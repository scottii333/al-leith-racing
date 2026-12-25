import { View } from 'react-native';

import { PullDownNote } from '@/components/ui/pull-down';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { SettingsGroup, SettingsInfoRow, SettingsRow } from '@/features/settings/settings-rows';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';
import { useSession } from '@/lib/session';

import { DeleteGroup } from './delete-group';
import { InviteAgainGroup } from './invite-again-group';
import { MemberHead } from './member-head';
import { isSelf, mayChange } from './member-list';
import { MemberBackRow, MemberPage, MemberWaiting } from './member-page';
import { RemoveGroup } from './remove-group';
import { useMemberView } from './use-member-view';

/**
 * One account from our server (system admin only): name, email, role, Send invite again, Remove
 * access and Delete account. The id comes from a link, so a made-up or unknown one shows "not found".
 */
export function MemberScreen({ accountId }: { accountId: unknown }) {
  const { t } = useTranslation();
  const { view, retry, pull } = useMemberView(accountId);
  if (view.show === 'not-found')
    return (
      <ScreenPlaceholder
        message={t('admin.notFound')}
        icon="user-circle"
        back={{ label: t('admin.back'), fallback: '/members/(account)/admin-members' }}
      />
    );
  if (view.show !== 'page') return <MemberWaiting show={view.show} onRetry={retry} />;
  return (
    <MemberPage pull={pull}>
      <View className="gap-compact">
        <MemberBackRow />
        <MemberHead member={view.member} />
      </View>
      <PullDownNote pull={pull} />
      <AccountGroup member={view.member} />
      <InviteAgainGroup member={view.member} />
      <RemoveGroup member={view.member} />
      <DeleteGroup member={view.member} />
    </MemberPage>
  );
}

/**
 * Name opens its sheet only where our server allows the change; the role is always read only. The
 * admin's own account, another admin and a removed account show the name read only too.
 */
function AccountGroup({ member }: { member: Account }) {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const session = useSession();
  const label = t('admin.detail.name');
  const changeable = mayChange(member, session);
  return (
    <SettingsGroup
      title={t('admin.detail.account')}
      footnote={isSelf(member, session) ? t('admin.detail.selfNote') : undefined}
    >
      {changeable ? (
        <SettingsRow
          label={label}
          value={member.fullName}
          icon="user-circle"
          onPress={() => openScreen(`/members/admin-name/${member.id}`)}
        />
      ) : (
        <SettingsInfoRow label={label} value={member.fullName} icon="user-circle" />
      )}
      {/* The role is fixed at the invite. To change it, delete the account and invite the person again. */}
      <SettingsInfoRow
        label={t('admin.detail.role')}
        value={t(`members.roles.${member.role}`)}
        icon="badge"
      />
    </SettingsGroup>
  );
}
