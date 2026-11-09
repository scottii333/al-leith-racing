import { useRouter } from 'expo-router';
import { useState } from 'react';

import { DEV_SESSIONS, DevRoleChoice, type DevChoice } from '@/features/sign-in/dev-role-choice';
import { SignInScreen } from '@/features/sign-in/sign-in-screen';
import { startSession } from '@/lib/session';

/** Sign in, opened full screen from Home. Close puts it away. */
export default function SignInRoute() {
  const router = useRouter();
  const [choice, setChoice] = useState<DevChoice>('trainer');

  // Development build only: until real sign-in exists, Sign in opens the members' area as the
  // chosen practice account. A released app keeps the button inactive (docs/members-area.md).
  const onSubmit = __DEV__
    ? () => {
        startSession(DEV_SESSIONS[choice]);
        router.replace('/members/home');
      }
    : undefined;
  const extra = __DEV__ ? <DevRoleChoice value={choice} onChange={setChoice} /> : undefined;

  return <SignInScreen onClose={() => router.back()} onSubmit={onSubmit} extra={extra} />;
}
