import { ProfileScreen } from '@/features/profile/profile-screen';
import { SAMPLE_SIGNED_IN } from '@/lib/data/community';

/** Members' Account tab: the signed-in member's own profile. */
export default function MembersAccountRoute() {
  return <ProfileScreen personKey={SAMPLE_SIGNED_IN} />;
}
