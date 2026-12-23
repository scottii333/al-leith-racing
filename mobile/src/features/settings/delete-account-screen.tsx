import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { FormScroll } from '@/components/ui/form-scroll';
import { PageHeader } from '@/components/ui/page-header';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { TextField } from '@/components/ui/text-field';
import { size, spacing } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';
import { useSession } from '@/lib/session';

import { settingsHref } from './settings-href';
import { useDeleteAccount } from './use-delete-account';

/**
 * Settings › Delete account: what goes, the password typed again, and a red button. Cognito checks
 * the password, then our server deletes the account at once (rule R21, decision 0097).
 */
export function DeleteAccountScreen() {
  const { t } = useTranslation();
  const session = useSession();
  const settings = settingsHref(session);
  const insets = useSafeAreaInsets();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  const form = useDeleteAccount();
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
        <PageHeader
          title={t('deleteAccount.title')}
          backLabel={t('password.back')}
          backTo={settings}
        />
        <Consequences trainer={session?.role === 'trainer'} />
        <TextField
          direction="ltr"
          label={t('signIn.password.label')}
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

/** What is lost, in a few short lines; a trainer's horses and races go too. */
function Consequences({ trainer }: { trainer: boolean }) {
  const { t } = useTranslation();
  return (
    <View className="gap-xs rounded-card border border-hairline bg-surface p-md">
      <Text className="text-body text-error">{t('deleteAccount.final')}</Text>
      <Text className="text-body text-foreground">{t('deleteAccount.goes')}</Text>
      {trainer ? (
        <Text className="text-body text-foreground">{t('deleteAccount.goesTrainer')}</Text>
      ) : null}
    </View>
  );
}
