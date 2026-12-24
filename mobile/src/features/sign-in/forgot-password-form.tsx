import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ErrorText } from '@/components/ui/error-text';
import { TextField } from '@/components/ui/text-field';
import { checkNewPassword, type NewPasswordProblem } from '@/features/settings/password-check';
import { NewPasswordFields } from '@/features/sign-in/new-password-fields';
import { ResendLink } from '@/features/sign-in/resend-link';
import {
  CODE_BOX_MAX,
  cleanEmail,
  cleanResetCode,
  EMAIL_MAX,
} from '@/features/sign-in/sign-in-check';
import { useNextField } from '@/hooks/use-next-field';
import { useTranslation } from '@/i18n';

type Shared = {
  /** True while Cognito answers: the button shows a spinner. */
  busy?: boolean;
  /** Why the last try did not work, already translated. */
  error?: string;
};

/** A quiet text button under the card's main button, like "Forgot password?" on Sign in. */
function CardLink({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="active:opacity-70 min-h-touch justify-center self-center"
    >
      <Text className="text-label text-primary">{title}</Text>
    </Pressable>
  );
}

type EmailProps = Shared & {
  onSubmit: (email: string) => void;
  onBack: () => void;
  /** The email already typed on Sign in. */
  initialEmail?: string;
};

/** Step 1: the email that gets the code. */
export function ForgotEmailForm(props: EmailProps) {
  const { onSubmit, onBack, busy = false, error, initialEmail } = props;
  const { t } = useTranslation();
  const [email, setEmail] = useState(initialEmail ?? '');
  const [badEmail, setBadEmail] = useState(false);

  const submit = () => {
    if (busy) return;
    const clean = cleanEmail(email);
    setBadEmail(!clean);
    if (clean) onSubmit(clean);
  };

  return (
    <View className="gap-md">
      <TextField
        direction="ltr"
        label={t('signIn.email.label')}
        placeholder={t('signIn.email.placeholder')}
        value={email}
        onChangeText={setEmail}
        maxLength={EMAIL_MAX}
        editable={!busy}
        keepFullStrength
        error={badEmail ? t('signIn.errors.email') : undefined}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={submit}
      />
      <ErrorText text={badEmail ? undefined : error} />
      <Button title={t('forgotPassword.send')} onPress={submit} loading={busy} />
      <CardLink title={t('forgotPassword.back')} onPress={onBack} />
    </View>
  );
}

type CodeProps = Shared & {
  onSubmit: (code: string, password: string) => void;
  onResend: () => void;
  /** When the last code was sent, for the wait on "Send a new code". */
  sentAt?: number;
  /** True while a new code is being sent. */
  sending?: boolean;
};

/** Step 2: the emailed code and the new password twice. */
export function ForgotCodeForm(props: CodeProps) {
  const { onSubmit, onResend, busy = false, error, sentAt, sending } = props;
  const { t } = useTranslation();
  const field = useNextField(3);
  const [code, setCode] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [problem, setProblem] = useState<NewPasswordProblem | 'code'>();

  const submit = () => {
    if (busy) return;
    const cleanCode = cleanResetCode(code);
    const found = cleanCode ? checkNewPassword(next, repeat) : 'code';
    setProblem(found);
    if (cleanCode && !found) onSubmit(cleanCode, next);
  };

  return (
    <View className="gap-md">
      <TextField
        direction="ltr"
        label={t('forgotPassword.code')}
        placeholder={t('forgotPassword.codePlaceholder')}
        value={code}
        onChangeText={setCode}
        maxLength={CODE_BOX_MAX}
        error={problem === 'code' ? t('forgotPassword.errors.code') : undefined}
        editable={!busy}
        keepFullStrength
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        {...field(0)}
      />
      <NewPasswordFields
        next={next}
        repeat={repeat}
        onChangeNext={setNext}
        onChangeRepeat={setRepeat}
        problem={problem === 'code' ? undefined : problem}
        editable={!busy}
        keys={[field(1), field(2)]}
        onDone={submit}
      />
      <ErrorText text={problem ? undefined : error} />
      <Button title={t('forgotPassword.save')} onPress={submit} loading={busy} disabled={sending} />
      <ResendLink sentAt={sentAt} sending={sending} disabled={busy} onPress={onResend} />
    </View>
  );
}
