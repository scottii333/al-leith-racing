import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { FormScroll } from '@/components/ui/form-scroll';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { TextField } from '@/components/ui/text-field';
import { size, spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';

import type { DeleteForm } from './use-delete-form';

type DeleteAccountPageProps = {
  /** Back and the title, and who is deleted when it is not the person's own account. */
  children: ReactNode;
  /** What is lost, a short line each. */
  goes: readonly string[];
  passwordLabel: string;
  form: DeleteForm;
};

/** A Delete account page: what goes, the password typed again, and a red button. */
export function DeleteAccountPage({ children, goes, passwordLabel, form }: DeleteAccountPageProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  const toggle = {
    show: t('password.show'),
    hide: t('password.hide'),
    showLabel: t('password.showLabel'),
    hideLabel: t('password.hideLabel'),
  };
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
        {children}
        <Consequences goes={goes} />
        <TextField
          testID="delete-account-password"
          direction="ltr"
          label={passwordLabel}
          value={form.password}
          onChangeText={form.change}
          autoComplete="current-password"
          textContentType="password"
          passwordToggle={toggle}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!form.deleting}
          keepFullStrength
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
          error={form.problem ? t(`deleteAccount.${form.problem}`) : undefined}
        />
        <Button
          testID="delete-account-confirm"
          title={t('deleteAccount.confirm')}
          variant="danger"
          onPress={form.confirm}
          loading={form.deleting}
        />
      </FormScroll>
      <AndroidStatusBarStrip />
    </View>
  );
}

function Consequences({ goes }: { goes: readonly string[] }) {
  const { t } = useTranslation();
  return (
    <View className="gap-xs rounded-card border border-hairline bg-surface p-md">
      <Text className="text-body text-error">{t('deleteAccount.final')}</Text>
      {goes.map((line) => (
        <Text key={line} className="text-body text-foreground">
          {line}
        </Text>
      ))}
    </View>
  );
}
