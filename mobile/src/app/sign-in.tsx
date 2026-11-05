import { Stack } from 'expo-router';

import { SignInForm } from '@/features/sign-in/sign-in-form';
import { useTranslation } from '@/i18n';

export default function SignInScreen() {
  const { t } = useTranslation();

  return (
    <>
      <Stack.Screen options={{ title: t('signIn.title') }} />
      <SignInForm />
    </>
  );
}
