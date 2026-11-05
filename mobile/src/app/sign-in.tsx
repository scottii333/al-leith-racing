import { useRouter } from 'expo-router';

import { SignInForm } from '@/features/sign-in/sign-in-form';

/** The sheet that slides up from Home. Close (or a swipe down) puts it away. */
export default function SignInScreen() {
  const router = useRouter();

  return <SignInForm onClose={() => router.back()} />;
}
