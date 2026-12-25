import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { setAppLocked } from '@/features/launch/app-lock';
import { PASSWORD_MIN } from '@/features/settings/password-check';
import { takeHandedOverEmail } from '@/features/sign-in/forgot-email';
import { ForgotCodeForm, ForgotEmailForm } from '@/features/sign-in/forgot-password-form';
import { SignInScreen } from '@/features/sign-in/sign-in-screen';
import { useForgotPassword } from '@/features/sign-in/use-forgot-password';
import { claimAppOpen } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';

/**
 * Forgot password, opened from Sign in: the email gets a 6-digit code from Cognito, then the code
 * and a new password sign the person in (decision 0057). Close goes back to Home.
 */
export default function ForgotPasswordRoute() {
  const router = useRouter();
  const { t } = useTranslation();
  const flow = useForgotPassword({
    onSignedIn: (othersStay) => {
      const open = () => {
        // The session was just rebuilt from this person's own pass, so Face ID is not asked for.
        setAppLocked(false);
        router.replace('/members/home');
      };
      if (!othersStay) return open();
      // Shown before this page leaves, because an iPhone closes an alert together with its page.
      const ok = { text: t('forgotPassword.ok'), onPress: open };
      Alert.alert(t('password.changed'), t('password.othersStay'), [ok]);
    },
    onChanged: () =>
      Alert.alert(t('forgotPassword.changed'), undefined, [
        { text: t('forgotPassword.ok'), onPress: () => router.replace('/sign-in') },
      ]),
  });
  // Read once, on the first draw, so a redraw never brings the old email back.
  const [typedBefore] = useState(takeHandedOverEmail);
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
          sentAt={flow.sentAt}
          sending={flow.working === 'send'}
          busy={flow.working === 'save'}
          error={error}
        />
      ) : (
        <ForgotEmailForm
          onSubmit={(email) => void flow.sendCode(email)}
          onBack={() => claimAppOpen() && router.replace('/sign-in')}
          busy={flow.working === 'send'}
          error={error}
          initialEmail={typedBefore}
        />
      )}
    </SignInScreen>
  );
}
