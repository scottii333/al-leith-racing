import { useTranslation } from '@/i18n';
import { useSession } from '@/lib/session';

import { ProfileView } from './profile-screen';
import { useSignedInName } from './use-signed-in-name';

/**
 * A trainer's own Account tab: their profile, made from their account, with Edit profile and Settings
 * (decision 0038). The photo comes with issue #199, and their updates and horses with our server (issue #156).
 */
export function OwnProfileScreen() {
  const { t } = useTranslation();
  const session = useSession();
  const name = useSignedInName();
  if (!session) return null;
  const owner = { id: session.userId, name, role: t(`members.roles.${session.role}`) };
  return <ProfileView owner={owner} own opened={false} />;
}
