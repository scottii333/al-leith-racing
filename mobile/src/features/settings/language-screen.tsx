import { useLocales } from 'expo-localization';
import { Alert, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PageHeader } from '@/components/ui/page-header';
import { size, spacing } from '@/constants/theme';
import { switchLanguage } from '@/hooks/use-language-direction';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { resolveLanguage, useTranslation } from '@/i18n';
import { getLanguageChoice, type LanguageChoice } from '@/lib/language-choice';

import { SettingsGroup, SettingsRow } from './settings-rows';

const CHOICES: readonly LanguageChoice[] = ['phone', 'en', 'ar'];

/** Settings › Language: the phone's language, English or Arabic. Changing it restarts the app once. */
export function LanguageScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const edges = useSafePadding({ top: spacing.sm, side: isTablet ? spacing.xl : spacing.md });
  const phoneLanguage = useLocales()[0]?.languageCode;
  const current = getLanguageChoice();

  const choose = (choice: LanguageChoice) => {
    if (choice === current) return;
    const name = t(`language.${resolveLanguage(choice, phoneLanguage)}`);
    Alert.alert(t('language.confirm', { language: name }), undefined, [
      { text: t('language.cancel'), style: 'cancel' },
      { text: t('language.restart'), onPress: () => void switchLanguage(choice, phoneLanguage) },
    ]);
  };
  const label = (choice: LanguageChoice) =>
    choice === 'phone' ? t('language.phone') : t(`language.${choice}`);

  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="never"
      contentContainerClassName="gap-lg self-center tablet:max-w-form"
      contentContainerStyle={{
        ...edges,
        width: '100%',
        paddingBottom: insets.bottom + size.tabBar + spacing.xl,
      }}
    >
      <PageHeader
        title={t('language.title')}
        backLabel={t('language.back')}
        fallback="/members/settings"
      />
      <SettingsGroup footnote={t('language.note')}>
        {CHOICES.map((choice) => (
          <SettingsRow
            key={choice}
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
  );
}
