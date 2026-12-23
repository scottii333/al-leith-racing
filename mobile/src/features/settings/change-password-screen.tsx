import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { FormScroll } from '@/components/ui/form-scroll';
import { PageHeader } from '@/components/ui/page-header';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { TextField } from '@/components/ui/text-field';
import { size, spacing } from '@/constants/theme';
import { useNextField } from '@/hooks/use-next-field';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import { useSession } from '@/lib/session';

import type { ChangeProblem } from './change-password-outcome';
import { PASSWORD_MIN } from './password-check';
import { settingsHref } from './settings-href';
import { useChangePassword } from './use-change-password';

/**
 * Settings › Change password: the current password, then the new one twice. The phone checks the
 * rules first, then Cognito checks the current password and saves the new one (decision 0090).
 */
export function ChangePasswordScreen() {
  const { t } = useTranslation();
  const settings = settingsHref(useSession());
  const insets = useSafeAreaInsets();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  const form = useChangePassword(settings);
  const min = String(PASSWORD_MIN);

  return (
    <View className="flex-1 bg-background">
      <FormScroll
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="gap-lg self-center"
        contentContainerStyle={{
          ...edges,
          width: '100%',
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
      >
        <PageHeader title={t('password.title')} backLabel={t('password.back')} backTo={settings} />
        <PasswordFields
          values={form.values}
          setters={form.setters}
          problem={form.problem}
          locked={form.saving}
        />
        <Text className="text-caption text-muted">{t('password.rule', { min })}</Text>
        <Button title={t('password.save')} onPress={form.save} loading={form.saving} />
      </FormScroll>
      <AndroidStatusBarStrip />
    </View>
  );
}

type Fields = { current: string; next: string; repeat: string };
type FieldsProps = {
  values: Fields;
  setters: Record<keyof Fields, (text: string) => void>;
  problem: ChangeProblem | undefined;
  /** Set while Cognito answers, so nothing can be typed or sent twice. */
  locked: boolean;
};

/** The three password boxes, each with Show/Hide and its own message when something is wrong. */
function PasswordFields({
  values: { current, next, repeat },
  setters,
  problem,
  locked,
}: FieldsProps) {
  const { t } = useTranslation();
  const field = useNextField(3);
  const min = String(PASSWORD_MIN);
  const toggle = {
    show: t('password.show'),
    hide: t('password.hide'),
    showLabel: t('password.showLabel'),
    hideLabel: t('password.hideLabel'),
  };
  return (
    <>
      <TextField
        direction="ltr"
        label={t('password.current')}
        value={current}
        onChangeText={setters.current}
        autoComplete="current-password"
        textContentType="password"
        passwordToggle={toggle}
        autoCapitalize="none"
        autoCorrect={false}
        editable={!locked}
        keepFullStrength
        {...field(0)}
        error={
          problem === 'missing' || problem === 'wrongCurrent' ? t(`password.${problem}`) : undefined
        }
      />
      <TextField
        direction="ltr"
        label={t('password.new')}
        value={next}
        onChangeText={setters.next}
        autoComplete="new-password"
        textContentType="newPassword"
        passwordToggle={toggle}
        autoCapitalize="none"
        autoCorrect={false}
        editable={!locked}
        keepFullStrength
        {...field(1)}
        error={
          problem === 'tooShort' || problem === 'same' || problem === 'notAccepted'
            ? t(`password.${problem}`, { min })
            : undefined
        }
      />
      <TextField
        direction="ltr"
        label={t('password.repeat')}
        value={repeat}
        onChangeText={setters.repeat}
        autoComplete="new-password"
        textContentType="newPassword"
        passwordToggle={toggle}
        autoCapitalize="none"
        autoCorrect={false}
        editable={!locked}
        keepFullStrength
        {...field(2)}
        error={problem === 'mismatch' ? t('password.mismatch') : undefined}
      />
    </>
  );
}
