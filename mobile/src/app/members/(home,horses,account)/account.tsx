import { MemberAccountScreen } from '@/features/profile/member-account-screen';
import { ProfileScreen } from '@/features/profile/profile-screen';
import { useTranslation } from '@/i18n';
import { useSession } from '@/lib/session';

/**
 * Members' Account tab, decided by the signed-in role. A trainer sees their own profile, the same
 * page owners see (Updates and Horses, no bio). Owners and the admin see their name and label.
 */
export default function MembersAccountRoute() {
  const { t } = useTranslation();
  const session = useSession();
  if (!session) return null;
  if (session.role === 'trainer') return <ProfileScreen personKey={session.trainerKey} />;
  return (
    <MemberAccountScreen
      name={session.fullName ?? t(`members.roles.${session.role}`)}
      badge={t(`members.roles.${session.role}`)}
    />
  );
}
