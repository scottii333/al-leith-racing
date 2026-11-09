import { useRef, type ReactNode } from 'react';
import { Text, View, type TextInputInstance } from 'react-native';

import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { useTranslation } from '@/i18n';

/**
 * The two boxes, "Forgot password?" and the Sign in button, with their keyboard behaviour.
 * It does not check or send anything yet; that comes with the backend. `onSubmit` is what Sign in does.
 */
export function SignInForm({ onSubmit, extra }: { onSubmit?: () => void; extra?: ReactNode }) {
  const { t } = useTranslation();
  const passwordRef = useRef<TextInputInstance>(null);

  return (
    <View className="gap-md">
      <TextField
        label={t('signIn.email.label')}
        placeholder={t('signIn.email.placeholder')}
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
      />
      {/* Looks only for now: it does nothing until password reset is built. */}
      <Text className="self-end text-label text-primary">{t('signIn.forgot')}</Text>
      {extra}
      <Button title={t('signIn.submit')} onPress={onSubmit} />
    </View>
  );
}
