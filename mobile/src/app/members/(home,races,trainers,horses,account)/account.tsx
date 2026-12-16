import { OwnProfileScreen } from '@/features/profile/own-profile-screen';
import { SettingsScreen } from '@/features/settings/settings-screen';
import { useSession } from '@/lib/session';

/**
 * Members' Account tab: a trainer sees their own profile, made from their account (decision 0038),
 * with Settings on top. Owners and the admin see their settings directly.
 */
export default function MembersAccountRoute() {
  const session = useSession();
  if (!session) return null;
  if (session.role === 'trainer') return <OwnProfileScreen />;
  return <SettingsScreen asTab />;
}
