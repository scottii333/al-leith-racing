import { useRouter } from 'expo-router';
import { useState } from 'react';

import { handOverEmail } from '@/features/sign-in/forgot-email';
import { SignInForm } from '@/features/sign-in/sign-in-form';
import { SignInScreen } from '@/features/sign-in/sign-in-screen';
import { claimAppOpen } from '@/hooks/use-open-screen';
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

/**
 * Sign in, opened full screen from Home. The account's role, from our API, decides which view opens;
 * an invited person first chooses their own password.
 */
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
    if (problem === 'new-password') return router.replace('/set-password');
    // Cognito asks for a new password when an admin reset it: the emailed code does that.
    if (problem === 'reset-password') {
      handOverEmail(email);
      return router.replace('/forgot-password');
    }
    if (problem) return setError(problem);
    // The password proves who it is, and the session is now theirs, so Face ID is not asked for.
    setAppLocked(false);
    router.replace('/members/home');
  };

  return (
    <SignInScreen
      onClose={() => busy || router.back()}
      title={t('signIn.welcome')}
      subtitle={t('signIn.subtitle')}
    >
      <SignInForm
        onSubmit={(email, password) => void onSubmit(email, password)}
        onForgot={(email) => {
          if (!claimAppOpen()) return;
          handOverEmail(email);
          router.replace('/forgot-password');
        }}
        onEdit={() => setError(undefined)}
        busy={busy}
        error={error ? t(ERROR_WORDS[error]) : undefined}
      />
    </SignInScreen>
  );
}
