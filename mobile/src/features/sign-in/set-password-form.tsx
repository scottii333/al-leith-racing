import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ErrorText } from '@/components/ui/error-text';
import { TextField } from '@/components/ui/text-field';
import {
  checkNewPassword,
  PASSWORD_MIN,
  type NewPasswordProblem,
} from '@/features/settings/password-check';
import { useNextField } from '@/hooks/use-next-field';
import { useTranslation } from '@/i18n';

type Props = {
  /** What Save does with the chosen password. Left out, the button does nothing. */
  onSubmit?: (password: string) => void;
  /** True while Cognito checks the password: the button shows a spinner. */
  busy?: boolean;
  /** Why the last try did not work, already translated. */
  error?: string;
};

/** After an invite: the new password twice, the length rule and Save and sign in. */
export function SetPasswordForm({ onSubmit, busy = false, error }: Props) {
  const { t } = useTranslation();
  const field = useNextField(2);
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [problem, setProblem] = useState<NewPasswordProblem>();
  const min = String(PASSWORD_MIN);
  const toggle = {
    show: t('password.show'),
    hide: t('password.hide'),
    showLabel: t('password.showLabel'),
    hideLabel: t('password.hideLabel'),
  };

  const submit = () => {
    if (!onSubmit || busy) return;
    const found = checkNewPassword(next, repeat);
    setProblem(found);
    if (!found) onSubmit(next);
  };

  // The phone offers a strong password and saves it, because both boxes say "new password".
  const box = {
    autoComplete: 'new-password',
    textContentType: 'newPassword',
    passwordToggle: toggle,
    autoCapitalize: 'none',
    autoCorrect: false,
  } as const;
  return (
    <View className="gap-md">
      <TextField
        label={t('setPassword.new')}
        value={next}
        onChangeText={setNext}
        {...box}
        {...field(0)}
        error={problem === 'tooShort' ? t('password.tooShort', { min }) : undefined}
      />
      <TextField
        label={t('setPassword.repeat')}
        value={repeat}
        onChangeText={setRepeat}
        {...box}
        {...field(1)}
        onSubmitEditing={submit}
        error={problem === 'mismatch' ? t('password.mismatch') : undefined}
      />
      <Text className="text-caption text-muted">{t('password.rule', { min })}</Text>
      <ErrorText text={problem ? undefined : error} />
      <Button title={t('setPassword.save')} onPress={submit} loading={busy} />
    </View>
  );
}

/** Shown in the card when Cognito stopped waiting, so the person starts again from Sign in. */
export function SetPasswordTimeUp({ onSignInAgain }: { onSignInAgain: () => void }) {
  const { t } = useTranslation();
  return (
    <View className="gap-md">
      <Text className="text-body font-semibold text-foreground">{t('setPassword.timeUp')}</Text>
      <Text className="text-label text-muted">{t('setPassword.timeUpHint')}</Text>
      <Button title={t('setPassword.signInAgain')} onPress={onSignInAgain} />
    </View>
  );
}
