import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { TextField } from '@/components/ui/text-field';
import { size, spacing } from '@/constants/theme';
import { useNextField } from '@/hooks/use-next-field';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { useSession } from '@/lib/session';

import { checkPasswordChange, PASSWORD_MIN, type PasswordProblem } from './password-check';
import { settingsHref } from './settings-href';

/**
 * Settings › Change password: the current password, then the new one twice. The checks run on the
 * phone for a quick answer; changing it needs our server, so for now Save says so.
 */
export function ChangePasswordScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const settings = settingsHref(useSession());
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ top: spacing.sm, side: isTablet ? spacing.xl : spacing.md });
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [problem, setProblem] = useState<PasswordProblem>();
  const min = String(PASSWORD_MIN);
  const save = () => {
    const found = checkPasswordChange({ current, next, repeat });
    setProblem(found);
    if (!found)
      Alert.alert(t('settings.needsServer'), undefined, [
        { text: t('newPost.ok'), onPress: () => router.dismissTo(settings) },
      ]);
  };

  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior="padding">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="gap-lg self-center tablet:max-w-form"
        contentContainerStyle={{
          ...edges,
          width: '100%',
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
      >
        <PageHeader title={t('password.title')} backLabel={t('password.back')} backTo={settings} />
        <Text className="text-body text-muted">{t('password.intro')}</Text>
        <PasswordFields
          values={{ current, next, repeat }}
          setters={{ current: setCurrent, next: setNext, repeat: setRepeat }}
          problem={problem}
        />
        <Text className="text-caption text-muted">{t('password.rule', { min })}</Text>
        <Button title={t('password.save')} onPress={save} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type Fields = { current: string; next: string; repeat: string };
type FieldsProps = {
  values: Fields;
  setters: Record<keyof Fields, (text: string) => void>;
  problem: PasswordProblem | undefined;
};

/** The three password boxes, each with Show/Hide and its own message when something is wrong. */
function PasswordFields({ values: { current, next, repeat }, setters, problem }: FieldsProps) {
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
        label={t('password.current')}
        value={current}
        onChangeText={setters.current}
        autoComplete="current-password"
        textContentType="password"
        passwordToggle={toggle}
        autoCapitalize="none"
        autoCorrect={false}
        {...field(0)}
        error={problem === 'missing' ? t('password.missing') : undefined}
      />
      <TextField
        label={t('password.new')}
        value={next}
        onChangeText={setters.next}
        autoComplete="new-password"
        textContentType="newPassword"
        passwordToggle={toggle}
        autoCapitalize="none"
        autoCorrect={false}
        {...field(1)}
        error={
          problem === 'tooShort' || problem === 'same'
            ? t(`password.${problem}`, { min })
            : undefined
        }
      />
      <TextField
        label={t('password.repeat')}
        value={repeat}
        onChangeText={setters.repeat}
        autoComplete="new-password"
        textContentType="newPassword"
        passwordToggle={toggle}
        autoCapitalize="none"
        autoCorrect={false}
        {...field(2)}
        error={problem === 'mismatch' ? t('password.mismatch') : undefined}
      />
    </>
  );
}
