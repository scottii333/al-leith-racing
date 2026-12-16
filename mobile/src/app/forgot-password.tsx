import { useRouter } from 'expo-router';
import { Alert } from 'react-native';

import { setAppLocked } from '@/features/launch/app-lock';
import { PASSWORD_MIN } from '@/features/settings/password-check';
import { ForgotCodeForm, ForgotEmailForm } from '@/features/sign-in/forgot-password-form';
import { SignInScreen } from '@/features/sign-in/sign-in-screen';
import { useForgotPassword } from '@/features/sign-in/use-forgot-password';
import { useTranslation } from '@/i18n';

/**
 * Forgot password, opened from Sign in: the email gets a 6-digit code from Cognito, then the code
 * and a new password sign the person in (decision 0057). Close goes back to Home.
 */
export default function ForgotPasswordRoute() {
  const router = useRouter();
  const { t } = useTranslation();
  const flow = useForgotPassword({
    onSignedIn: () => {
      // The session was just rebuilt from this person's own pass, so Face ID is not asked for.
      setAppLocked(false);
      router.replace('/members/home');
    },
    onChanged: () =>
      Alert.alert(t('forgotPassword.changed'), undefined, [
        { text: t('forgotPassword.ok'), onPress: () => router.dismissTo('/sign-in') },
      ]),
  });
  const error = flow.error ? t(flow.error, { min: String(PASSWORD_MIN) }) : undefined;

  return (
    <SignInScreen
      onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      title={t(flow.email ? 'forgotPassword.codeTitle' : 'forgotPassword.title')}
      subtitle={
        flow.email
          ? t('forgotPassword.codeSubtitle', { email: flow.email })
          : t('forgotPassword.subtitle')
      }
    >
      {flow.email ? (
        <ForgotCodeForm
          onSubmit={(code, password) => void flow.save(code, password)}
          onResend={() => flow.email && void flow.sendCode(flow.email)}
          note={flow.resent ? t('forgotPassword.resent') : undefined}
          sentAt={flow.sentAt}
          sending={flow.working === 'send'}
          busy={flow.working === 'save'}
          error={error}
        />
      ) : (
        <ForgotEmailForm
          onSubmit={(email) => void flow.sendCode(email)}
          onBack={() => router.dismissTo('/sign-in')}
          busy={flow.working === 'send'}
          error={error}
        />
      )}
    </SignInScreen>
  );
}
