import { Redirect } from 'expo-router';

import { CommunityScreen } from '@/features/community/community-screen';
import { seesAllTrainers, useSession } from '@/lib/session';

/** The Trainers tab (owners and the admin). A trainer has no such tab, so a link here opens Updates. */
export default function MembersTrainersRoute() {
  const session = useSession();
  if (session && !seesAllTrainers(session)) return <Redirect href="/members/(home)/home" />;
  return <CommunityScreen />;
}
