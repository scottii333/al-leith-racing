import { useRouter } from 'expo-router';

import { SignInScreen } from '@/features/sign-in/sign-in-screen';

/** Sign in, opened full screen from Home. Close puts it away. */
export default function SignInRoute() {
  const router = useRouter();

  return <SignInScreen onClose={() => router.back()} />;
}
