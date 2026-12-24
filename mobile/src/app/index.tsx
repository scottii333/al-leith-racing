import { Redirect } from 'expo-router';
import { useEffect } from 'react';

import { WelcomeScreen } from '@/features/home/welcome-screen';
import { showsUnlock, useAppLocked, useSwitchingAccount } from '@/features/launch/app-lock';
import { getSignedInLanding, landedAfterSignIn } from '@/features/launch/start-up';
import { UnlockScreen } from '@/features/launch/unlock-screen';
import { ScreenReady } from '@/lib/observe';
import { useSession } from '@/lib/session';

/** To the page a signed-in person lands on, which is forgotten once this screen has made way for it. */
function ToMembers() {
  useEffect(() => landedAfterSignIn, []);
  // withAnchor puts the tab's first page under the landing page, so Back from Language returns to Account.
  return <Redirect href={getSignedInLanding()} withAnchor />;
}

/** The address "/": the first screen after the app opens, or the members' area when still signed in. */
export default function Index() {
  const session = useSession();
  const locked = useAppLocked();
  const switching = useSwitchingAccount();
  if (showsUnlock({ hasSession: !!session, locked, switching })) {
    return (
      <>
        <UnlockScreen />
        <ScreenReady />
      </>
    );
  }
  if (session) return <ToMembers />;
  return (
    <>
      <WelcomeScreen />
      <ScreenReady />
    </>
  );
}
