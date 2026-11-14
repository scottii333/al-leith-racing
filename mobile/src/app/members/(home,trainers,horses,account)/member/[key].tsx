import { useLocalSearchParams } from 'expo-router';

import { ProfileScreen } from '@/features/profile/profile-screen';

/** Someone's profile, opened as /members/member/<key> from the Community or a post. */
export default function MembersProfileRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return <ProfileScreen personKey={key} opened />;
}
