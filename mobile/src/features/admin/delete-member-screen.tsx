import { Text, View } from 'react-native';

import { LogoAvatar } from '@/components/ui/logo-avatar';
import { size } from '@/constants/theme';
import { DeleteAccountPage } from '@/features/settings/delete-account-page';
import { useTranslation } from '@/i18n';
import type { Account } from '@/lib/api/members';
import { useSession } from '@/lib/session';

import { mayDelete } from './member-list';
import { MemberNotFound } from './member-not-found';
import { MemberBackRow, MemberWaiting } from './member-page';
import { useDeleteMember } from './use-delete-member';
import { useMemberView } from './use-member-view';

/**
 * Members › an account › Delete account: who it is, what goes, and the admin's own password (decision
 * 0117). Never the admin's own account or another admin's, which our server refuses.
 */
export function DeleteMemberScreen({ accountId }: { accountId: unknown }) {
  const { t } = useTranslation();
  const session = useSession();
  const title = t('deleteAccount.title');
  const { view, retry } = useMemberView(accountId);
  if (view.show === 'not-found' || (view.show === 'page' && !mayDelete(view.member, session)))
    return <MemberNotFound title={title} page />;
  if (view.show !== 'page') return <MemberWaiting title={title} show={view.show} onRetry={retry} />;
  return <DeleteMember member={view.member} title={title} />;
}

function DeleteMember({ member, title }: { member: Account; title: string }) {
  const { t } = useTranslation();
  const form = useDeleteMember(member.id);
  const trainer = member.role === 'trainer';
  return (
    <DeleteAccountPage
      goes={[t('admin.delete.goes'), ...(trainer ? [t('admin.delete.goesTrainer')] : [])]}
      passwordLabel={t('admin.delete.password')}
      form={form}
    >
      <MemberBackRow title={title} />
      <Who member={member} />
    </DeleteAccountPage>
  );
}

/** Names the person, so nobody is deleted by a tap on the wrong row. */
function Who({ member }: { member: Account }) {
  const { t } = useTranslation();
  const about = [t(`members.roles.${member.role}`), member.email].filter(Boolean);
  return (
    <View
      accessible
      accessibilityLabel={[member.fullName, ...about].join(', ')}
      className="flex-row items-center gap-compact rounded-card border border-hairline bg-surface p-md"
    >
      <LogoAvatar photoUrl={member.photoUrl} size={size.avatar} />
      <View className="flex-1 gap-hair">
        <Text className="font-display text-heading text-foreground">{member.fullName}</Text>
        <Text className="text-caption text-muted">{about.join(' · ')}</Text>
      </View>
    </View>
  );
}
