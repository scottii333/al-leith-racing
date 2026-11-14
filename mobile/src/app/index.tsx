import { Redirect } from 'expo-router';

import { WelcomeScreen } from '@/features/home/welcome-screen';
import { getSignedInLanding } from '@/features/launch/start-up';
import { useSession } from '@/lib/session';

/** The address "/": the first screen after the app opens, or the members' area when still signed in. */
export default function Index() {
  const session = useSession();
  if (session) return <Redirect href={getSignedInLanding()} />;
  return <WelcomeScreen />;
}
