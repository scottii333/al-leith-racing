import { useRef } from 'react';
import { ScrollView, Text, View, type TextInputInstance } from 'react-native';

import { Button } from '@/components/ui/button';
import { GlassPill } from '@/components/ui/glass-pill';
import { Logo } from '@/components/ui/logo';
import { TextField } from '@/components/ui/text-field';
import { spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';

const LOGO_SIZE = 72;

/**
 * The look and feel of sign-in: heading, the two boxes, the buttons and the keyboard
 * behaviour. It does not check or send anything yet; that comes later.
 */
export function SignInForm({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const passwordRef = useRef<TextInputInstance>(null);
  // A sheet starts below the notch, so only the home bar and sides need the phone's sizes.
  const padding = {
    ...useSafePadding({ bottom: spacing.lg, side: spacing.lg }),
    paddingTop: spacing.md,
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      className="bg-background"
      contentContainerClassName="items-center"
      contentContainerStyle={padding}
    >
      <View className="w-full max-w-form gap-lg">
        <View className="items-end">
          <GlassPill
            label={t('signIn.close')}
            icon={{ ios: 'xmark', android: 'close' }}
            onPress={onClose}
          />
        </View>

        <View className="items-center gap-sm">
          <Logo size={LOGO_SIZE} alt={t('welcome.logoAlt')} />
          <Text accessibilityRole="header" className="text-center text-title text-foreground">
            {t('signIn.welcome')}
          </Text>
          <Text className="text-center text-body text-muted">{t('signIn.subtitle')}</Text>
        </View>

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
        </View>

        <Button title={t('signIn.submit')} />
      </View>
    </ScrollView>
  );
}
