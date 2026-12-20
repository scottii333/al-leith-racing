import { useRef, useState } from 'react';
import { Keyboard, Pressable, Text, View, type TextInputInstance } from 'react-native';

import { ErrorText } from '@/components/ui/error-text';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import {
  checkSignInDetails,
  cleanEmail,
  EMAIL_MAX,
  PASSWORD_MAX,
} from '@/features/sign-in/sign-in-check';
import { useTranslation } from '@/i18n';

type Props = {
  /** What Sign in does with the typed details. Left out, the button does nothing. */
  onSubmit?: (email: string, password: string) => void;
  /** True while the details are being checked: the button shows a spinner. */
  busy?: boolean;
  /** Why the last try did not work, already translated. */
  error?: string;
  /** Opens Forgot password, with the email typed so far when it looks like one. */
  onForgot?: (email: string | undefined) => void;
  /** The person changed a box, so the last answer no longer applies. */
  onEdit?: () => void;
};

/** The two boxes, "Forgot password?" and the Sign in button, with their keyboard behaviour. */
export function SignInForm({ onSubmit, busy = false, error, onForgot, onEdit }: Props) {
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

  const openForgot = () => {
    Keyboard.dismiss();
    onForgot?.(cleanEmail(email));
  };

  // Typing again answers the last message, so it goes away with the first key.
  const edit = (box: 'email' | 'password', set: (text: string) => void) => (text: string) => {
    set(text);
    setProblem((now) => (now === box ? undefined : now));
    onEdit?.();
  };

  return (
    <View className="gap-md">
      <TextField
        direction="ltr"
        label={t('signIn.email.label')}
        placeholder={t('signIn.email.placeholder')}
        value={email}
        onChangeText={edit('email', setEmail)}
        maxLength={EMAIL_MAX}
        editable={!busy}
        keepFullStrength
        error={problem === 'email' ? t('signIn.errors.email') : undefined}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        textContentType="username"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        direction="ltr"
        ref={passwordRef}
        label={t('signIn.password.label')}
        value={password}
        onChangeText={edit('password', setPassword)}
        editable={!busy}
        keepFullStrength
        maxLength={PASSWORD_MAX}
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
        accessibilityState={{ disabled: busy }}
        disabled={busy}
        onPress={openForgot}
        className="active:opacity-60 min-h-touch justify-center self-end"
      >
        <Text className="text-label text-primary">{t('signIn.forgot')}</Text>
      </Pressable>
      <ErrorText text={problem ? undefined : error} />
      <Button title={t('signIn.submit')} onPress={submit} loading={busy} />
    </View>
  );
}
