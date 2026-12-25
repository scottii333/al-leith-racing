import { useEffect } from 'react';

import { afterSignOut } from '@/lib/auth/sign-out-steps';
import { followSignIn } from '@/lib/forget-member';
import { useSession } from '@/lib/session';

/** Removes what a member's use left on this phone, once nobody is signed in on it. */
export function useForgetMember(ready: boolean): void {
  const signedIn = useSession() !== undefined;

  useEffect(() => {
    void followSignIn(ready, signedIn);
  }, [ready, signedIn]);

  // A sign-out with no session on screen changes nothing above, so it is told here.
  useEffect(() => afterSignOut(() => void followSignIn(true, false)), []);
}
