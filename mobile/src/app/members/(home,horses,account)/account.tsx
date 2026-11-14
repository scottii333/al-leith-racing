import { ProfileScreen } from '@/features/profile/profile-screen';
import { SettingsScreen } from '@/features/settings/settings-screen';
import { useSession } from '@/lib/session';

/**
 * Members' Account tab, decided by the signed-in role. A trainer sees their own profile, the same
 * page owners see. Owners and the admin see their settings directly (decision 0038).
 */
export default function MembersAccountRoute() {
  const session = useSession();
  if (!session) return null;
  if (session.role === 'trainer') return <ProfileScreen personKey={session.trainerKey} />;
  return <SettingsScreen asTab />;
}
