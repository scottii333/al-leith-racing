import { Redirect } from 'expo-router';

import { WelcomeScreen } from '@/features/home/welcome-screen';
import { useAppLocked } from '@/features/launch/app-lock';
import { getSignedInLanding } from '@/features/launch/start-up';
import { UnlockScreen } from '@/features/launch/unlock-screen';
import { ScreenReady } from '@/lib/observe';
import { useSession } from '@/lib/session';

/** The address "/": the first screen after the app opens, or the members' area when still signed in. */
export default function Index() {
  const session = useSession();
  const locked = useAppLocked();
  if (session && locked) {
    return (
      <>
        <UnlockScreen />
        <ScreenReady />
      </>
    );
  }
  // withAnchor puts the tab's first page under the landing page, so Back from Language returns to Account.
  if (session) return <Redirect href={getSignedInLanding()} withAnchor />;
  return (
    <>
      <WelcomeScreen />
      <ScreenReady />
    </>
  );
}
