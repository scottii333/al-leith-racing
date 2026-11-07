import { useRouter } from 'expo-router';

import { SignInScreen } from '@/features/sign-in/sign-in-screen';

/** Sign in, opened full screen from Home. Close puts it away. */
export default function SignInRoute() {
  const router = useRouter();

  // Development build only: until real sign-in exists, Sign in opens the members' area so its
  // screens can be reviewed. A released app keeps the button inactive (docs/members-area.md).
  const onSubmit = __DEV__ ? () => router.replace('/members/home') : undefined;

  return <SignInScreen onClose={() => router.back()} onSubmit={onSubmit} />;
}
