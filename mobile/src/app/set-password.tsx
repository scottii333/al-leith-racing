import { useRouter } from 'expo-router';
import { useState } from 'react';

import { setAppLocked } from '@/features/launch/app-lock';
import { PASSWORD_MIN } from '@/features/settings/password-check';
import { SetPasswordForm, SetPasswordTimeUp } from '@/features/sign-in/set-password-form';
import { SignInScreen } from '@/features/sign-in/sign-in-screen';
import { useTranslation, type MessageKey } from '@/i18n';
import { setNewPasswordWithCognito, type NewPasswordAnswer } from '@/lib/auth/cognito';

type Refusal = Exclude<NewPasswordAnswer, 'signed-in' | 'time-up'>;

const ERROR_WORDS: Record<Refusal, MessageKey> = {
  'weak-password': 'setPassword.weak',
  network: 'signIn.errors.network',
  unavailable: 'signIn.errors.unavailable',
};

/**
 * Set your password, opened by Sign in when an invited person used their temporary password
 * (decision 0057). Close goes back to Home; the invite password still works until it expires.
 */
export default function SetPasswordRoute() {
  const router = useRouter();
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<NewPasswordAnswer>();

  const onSubmit = async (password: string) => {
    setBusy(true);
    setAnswer(undefined);
    let result: NewPasswordAnswer;
    try {
      result = await setNewPasswordWithCognito(password);
    } finally {
      // Even an unexpected failure frees the button, so the person can try again.
      setBusy(false);
    }
    setAnswer(result);
    if (result !== 'signed-in') return;
    // The new password proves who it is, so Face ID is not asked for straight after.
    setAppLocked(false);
    router.replace('/members/home');
  };

  const refusal = answer === 'signed-in' || answer === 'time-up' ? undefined : answer;
  return (
    <SignInScreen
      onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      title={t('setPassword.title')}
      subtitle={t('setPassword.subtitle')}
    >
      {answer === 'time-up' ? (
        <SetPasswordTimeUp onSignInAgain={() => router.replace('/sign-in')} />
      ) : (
        <SetPasswordForm
          onSubmit={(password) => void onSubmit(password)}
          busy={busy}
          error={refusal ? t(ERROR_WORDS[refusal], { min: String(PASSWORD_MIN) }) : undefined}
        />
      )}
    </SignInScreen>
  );
}
