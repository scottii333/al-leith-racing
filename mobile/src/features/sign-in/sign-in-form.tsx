import { useRef, useState } from 'react';
import { Alert, Keyboard, Pressable, Text, View, type TextInputInstance } from 'react-native';

import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { checkSignInDetails } from '@/features/sign-in/sign-in-check';
import { useTranslation } from '@/i18n';

type Props = {
  /** What Sign in does with the typed details. Left out, the button does nothing. */
  onSubmit?: (email: string, password: string) => void;
  /** True while the details are being checked: the button shows a spinner. */
  busy?: boolean;
  /** Why the last try did not work, already translated. */
  error?: string;
};

/** The two boxes, "Forgot password?" and the Sign in button, with their keyboard behaviour. */
export function SignInForm({ onSubmit, busy = false, error }: Props) {
  const { t } = useTranslation();
  const passwordRef = useRef<TextInputInstance>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<'email' | 'password'>();

  const submit = () => {
    if (!onSubmit || busy) return;
    const check = checkSignInDetails(email, password);
    setProblem(check.ok ? undefined : check.problem);
    if (check.ok) onSubmit(check.email, password);
  };

  // Reset needs the server, so for now a tap says so instead of doing nothing.
  const explainReset = () => {
    Keyboard.dismiss();
    Alert.alert(t('signIn.forgotNeedsServer'), undefined, [{ text: t('signIn.ok') }]);
  };

  return (
    <View className="gap-md">
      <TextField
        label={t('signIn.email.label')}
        placeholder={t('signIn.email.placeholder')}
        value={email}
        onChangeText={setEmail}
        error={problem === 'email' ? t('signIn.errors.email') : undefined}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        textContentType="emailAddress"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        label={t('signIn.password.label')}
        value={password}
        onChangeText={setPassword}
        error={problem === 'password' ? t('signIn.errors.password') : undefined}
        passwordToggle={{
          show: t('signIn.password.show'),
          hide: t('signIn.password.hide'),
          showLabel: t('signIn.password.showLabel'),
          hideLabel: t('signIn.password.hideLabel'),
        }}
        autoCapitalize="none"
        autoComplete="current-password"
        autoCorrect={false}
        textContentType="password"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <Pressable
        accessibilityRole="button"
        onPress={explainReset}
        className="active:opacity-60 min-h-touch justify-center self-end"
      >
        <Text className="text-label text-primary">{t('signIn.forgot')}</Text>
      </Pressable>
      {error && !problem ? (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          className="text-label text-error"
        >
          {error}
        </Text>
      ) : null}
      <Button title={t('signIn.submit')} onPress={submit} loading={busy} />
    </View>
  );
}
