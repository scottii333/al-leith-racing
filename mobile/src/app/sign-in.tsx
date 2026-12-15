import { useRouter } from 'expo-router';
import { useState } from 'react';

import { SignInForm } from '@/features/sign-in/sign-in-form';
import { SignInScreen } from '@/features/sign-in/sign-in-screen';
import { useTranslation, type MessageKey } from '@/i18n';
import { setAppLocked } from '@/features/launch/app-lock';
import { signIn, type SignInError } from '@/lib/auth';

const ERROR_WORDS: Record<SignInError, MessageKey> = {
  'wrong-details': 'signIn.errors.wrongDetails',
  'too-many': 'signIn.errors.tooMany',
  'no-access': 'signIn.errors.noAccess',
  unavailable: 'signIn.errors.unavailable',
  network: 'signIn.errors.network',
};

/** Sign in, opened full screen from Home. The account's role decides which view opens. */
export default function SignInRoute() {
  const router = useRouter();
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<SignInError>();

  const onSubmit = async (email: string, password: string) => {
    setBusy(true);
    setError(undefined);
    let problem: Awaited<ReturnType<typeof signIn>>;
    try {
      problem = await signIn(email, password);
    } finally {
      // Even an unexpected failure frees the button, so the person can try again.
      setBusy(false);
    }
    if (problem) {
      setError(problem);
      return;
    }
    // The password proves who it is, so Face ID is not asked for straight after.
    setAppLocked(false);
    router.replace('/members/home');
  };

  return (
    <SignInScreen
      onClose={() => router.back()}
      title={t('signIn.welcome')}
      subtitle={t('signIn.subtitle')}
    >
      <SignInForm
        onSubmit={(email, password) => void onSubmit(email, password)}
        busy={busy}
        error={error ? t(ERROR_WORDS[error]) : undefined}
      />
    </SignInScreen>
  );
}
