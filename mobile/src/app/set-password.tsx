import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { setAppLocked } from '@/features/launch/app-lock';
import { PASSWORD_MIN } from '@/features/settings/password-check';
import { SetPasswordForm, SetPasswordTimeUp } from '@/features/sign-in/set-password-form';
import { SignInScreen } from '@/features/sign-in/sign-in-screen';
import { claimAppOpen } from '@/hooks/use-open-screen';
import { useTranslation, type MessageKey } from '@/i18n';
import { setNewPassword, type NewPasswordResult } from '@/lib/auth';

type Refusal = Exclude<NewPasswordResult, 'time-up' | 'saved' | undefined>;

const ERROR_WORDS: Record<Refusal, MessageKey> = {
  'weak-password': 'setPassword.weak',
  'password-refused': 'password.notAccepted',
  network: 'signIn.errors.network',
  unavailable: 'signIn.errors.unavailable',
};

/**
 * Set your password, opened by Sign in when an invited person used their temporary password
 * (decision 0057). Close goes back; the invite password still works until it expires.
 */
export default function SetPasswordRoute() {
  const router = useRouter();
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<NewPasswordResult | 'none'>('none');

  const onSubmit = async (password: string) => {
    setBusy(true);
    setAnswer('none');
    let result: NewPasswordResult;
    try {
      result = await setNewPassword(password);
    } finally {
      // Even an unexpected failure frees the button, so the person can try again.
      setBusy(false);
    }
    if (result === 'saved') {
      return Alert.alert(t('forgotPassword.changed'), undefined, [
        { text: t('forgotPassword.ok'), onPress: () => router.replace('/sign-in') },
      ]);
    }
    if (result) return setAnswer(result);
    // The session was just built from this person's own pass, so Face ID is not asked for.
    setAppLocked(false);
    router.replace('/members/home');
  };

  const refusal =
    answer === 'none' || answer === 'time-up' || answer === 'saved' ? undefined : answer;
  return (
    <SignInScreen
      onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      title={t('setPassword.title')}
      subtitle={t('setPassword.subtitle')}
    >
      {answer === 'time-up' ? (
        <SetPasswordTimeUp onSignInAgain={() => claimAppOpen() && router.replace('/sign-in')} />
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
