import { useSignedInName } from '@/features/profile/use-signed-in-name';
import { useTranslation } from '@/i18n';

import type { AdminMember } from './member-list';

/** Names for the admin's lists: a trainer's from the team, and the admin's own from their sign-in pass. */
export function useMemberName(): (member: AdminMember) => string {
  const { t } = useTranslation();
  const myName = useSignedInName();
  return (member) => (member.key === 'me' ? myName : t(`team.members.${member.key}.name`));
}

/** The role line under a name: "System admin", or "Trainer · UK". */
export function useMemberRole(): (member: AdminMember) => string {
  const { t } = useTranslation();
  return (member) =>
    member.key === 'me' ? t('members.roles.system_admin') : t(`team.members.${member.key}.role`);
}
