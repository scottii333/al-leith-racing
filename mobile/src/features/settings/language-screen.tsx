import { useLocales } from 'expo-localization';
import { Alert, I18nManager, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageHeader } from '@/components/ui/page-header';
import { AndroidStatusBarStrip } from '@/components/ui/status-bar-strip';
import { size, spacing } from '@/constants/theme';
import { needsReload, switchLanguage } from '@/hooks/use-language-direction';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { resolveLanguage, useTranslation } from '@/i18n';
import { type LanguageChoice, useLanguageChoice } from '@/lib/language-choice';
import { useSession } from '@/lib/session';

import { settingsHref } from './settings-href';
import { SettingsGroup, SettingsRow } from './settings-rows';

const CHOICES: readonly LanguageChoice[] = ['phone', 'en', 'ar'];

/**
 * Settings › Language: the phone's language, English or Arabic. A change that keeps the reading
 * direction applies at once; one that turns it around asks first, then reloads once (decision 0044).
 */
export function LanguageScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const edges = useSafePadding({ top: spacing.sm, side: spacing.md });
  const phoneLanguage = useLocales()[0]?.languageCode;
  const current = useLanguageChoice();
  const session = useSession();

  const choose = (choice: LanguageChoice) => {
    if (choice === current) return;
    if (!needsReload(I18nManager.isRTL, choice, phoneLanguage)) {
      void switchLanguage(choice, phoneLanguage);
      return;
    }
    const name = t(`language.${resolveLanguage(choice, phoneLanguage)}`);
    Alert.alert(t('language.confirm', { language: name }), t('language.confirmNote'), [
      { text: t('language.cancel'), style: 'cancel' },
      { text: t('language.restart'), onPress: () => void switchLanguage(choice, phoneLanguage) },
    ]);
  };
  const label = (choice: LanguageChoice) =>
    choice === 'phone' ? t('language.phone') : t(`language.${choice}`);

  return (
    <>
      <ScrollView
        className="bg-background"
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="gap-lg self-center"
        contentContainerStyle={{
          ...edges,
          width: '100%',
          paddingBottom: insets.bottom + size.tabBar + spacing.xl,
        }}
      >
        <PageHeader
          title={t('language.title')}
          backLabel={t('language.back')}
          backTo={settingsHref(session)}
        />
        <SettingsGroup>
          {CHOICES.map((choice) => (
            <SettingsRow
              key={choice}
              tall
              label={label(choice)}
              sub={
                choice === 'phone'
                  ? t('language.phoneSub', {
                      language: t(`language.${resolveLanguage('phone', phoneLanguage)}`),
                    })
                  : undefined
              }
              kind="action"
              selected={choice === current}
              onPress={() => choose(choice)}
            />
          ))}
        </SettingsGroup>
      </ScrollView>
      <AndroidStatusBarStrip />
    </>
  );
}
