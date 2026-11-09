import { MemberAccountScreen } from '@/features/profile/member-account-screen';
import { ProfileScreen } from '@/features/profile/profile-screen';
import { useSession } from '@/lib/session';

/** Members' Account tab: a trainer's own profile, or an owner's Account. Decided by the signed-in role. */
export default function MembersAccountRoute() {
  const session = useSession();
  if (!session) return null;
  return session.role === 'trainer' ? (
    <ProfileScreen personKey={session.trainerKey} />
  ) : (
    <MemberAccountScreen fullName={session.fullName} role={session.role} />
  );
}
