import { useLocalSearchParams } from 'expo-router';

import { ProfileScreen } from '@/features/profile/profile-screen';

/** A trainer account's profile, opened as /members/member/<account id> from the Trainers or an update. */
export default function MembersProfileRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return <ProfileScreen personKey={key} opened />;
}
