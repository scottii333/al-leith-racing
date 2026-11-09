import { useRouter } from 'expo-router';

import { SignInScreen } from '@/features/sign-in/sign-in-screen';
import { SAMPLE_SIGNED_IN } from '@/lib/data/community';
import { startSession } from '@/lib/session';

/** Sign in, opened full screen from Home. Close puts it away. */
export default function SignInRoute() {
  const router = useRouter();

  // Development build only, until real sign-in reads the role from our database: Sign in opens the
  // members' area as the sample trainer. A released app keeps the button inactive (docs/members-area.md).
  const onSubmit = __DEV__
    ? () => {
        startSession({ role: 'trainer', trainerKey: SAMPLE_SIGNED_IN });
        router.replace('/members/home');
      }
    : undefined;

  return <SignInScreen onClose={() => router.back()} onSubmit={onSubmit} />;
}
