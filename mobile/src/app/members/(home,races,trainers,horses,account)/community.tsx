import { Redirect } from 'expo-router';

/** The old link to the trainers list (/members/community) now opens the Trainers tab. */
export default function MembersCommunityRoute() {
  return <Redirect href="/members/(trainers)/trainers" />;
}
