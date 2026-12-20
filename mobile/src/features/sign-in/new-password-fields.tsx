import { Text } from 'react-native';

import { TextField } from '@/components/ui/text-field';
import {
  PASSWORD_MAX,
  PASSWORD_MIN,
  type NewPasswordProblem,
} from '@/features/settings/password-check';
import type { useNextField } from '@/hooks/use-next-field';
import { useTranslation } from '@/i18n';

type KeyboardMoves = ReturnType<ReturnType<typeof useNextField>>;

type Props = {
  next: string;
  repeat: string;
  onChangeNext: (text: string) => void;
  onChangeRepeat: (text: string) => void;
  problem: NewPasswordProblem | undefined;
  /** The keyboard's Next for each box, from the form's `useNextField`. */
  keys: [KeyboardMoves, KeyboardMoves];
  /** False while the new password is being sent, so the boxes cannot change under the request. */
  editable?: boolean;
  /** What the keyboard's Done does on the second box. */
  onDone: () => void;
};

/** The new password twice and the length rule, shared by Set your password and Forgot password. */
export function NewPasswordFields(props: Props) {
  const { next, repeat, onChangeNext, onChangeRepeat, problem, keys, onDone, editable } = props;
  const { t } = useTranslation();
  const min = String(PASSWORD_MIN);
  // The phone offers a strong password and saves it, because both boxes say "new password".
  const box = {
    direction: 'ltr',
    autoComplete: 'new-password',
    textContentType: 'newPassword',
    autoCapitalize: 'none',
    autoCorrect: false,
    editable,
    keepFullStrength: true,
    // Cognito refuses a longer password, so the box stops there.
    maxLength: PASSWORD_MAX,
    passwordToggle: {
      show: t('password.show'),
      hide: t('password.hide'),
      showLabel: t('password.showLabel'),
      hideLabel: t('password.hideLabel'),
    },
  } as const;
  return (
    <>
      <TextField
        label={t('setPassword.new')}
        value={next}
        onChangeText={onChangeNext}
        {...box}
        {...keys[0]}
        error={problem === 'tooShort' ? t('password.tooShort', { min }) : undefined}
      />
      <TextField
        label={t('setPassword.repeat')}
        value={repeat}
        onChangeText={onChangeRepeat}
        {...box}
        {...keys[1]}
        onSubmitEditing={onDone}
        error={problem === 'mismatch' ? t('password.mismatch') : undefined}
      />
      <Text className="text-caption text-muted">{t('password.rule', { min })}</Text>
    </>
  );
}
