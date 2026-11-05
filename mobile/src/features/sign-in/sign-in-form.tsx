import { useRef } from 'react';
import { ScrollView, View, type TextInputInstance } from 'react-native';

import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { useTranslation } from '@/i18n';

/**
 * The look and feel of sign-in: layout, keyboard behaviour and the show/hide
 * password control. It does not check or send anything yet; that comes later.
 */
export function SignInForm() {
  const { t } = useTranslation();
  const passwordRef = useRef<TextInputInstance>(null);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      className="bg-background"
      contentContainerClassName="items-center p-lg"
    >
      <View className="w-full max-w-form gap-md">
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

        <Button title={t('signIn.submit')} />
      </View>
    </ScrollView>
  );
}
