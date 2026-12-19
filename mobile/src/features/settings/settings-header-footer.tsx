import Constants from 'expo-constants';
import { Text, View } from 'react-native';

import { Logo } from '@/components/ui/logo';
import { PageHeader } from '@/components/ui/page-header';
import { size } from '@/constants/theme';
import { useTranslation } from '@/i18n';

/** "Account" as the tab's own title, or Back and "Settings" when opened from a trainer's profile. */
export function SettingsTitle({ asTab }: { asTab: boolean }) {
  const { t } = useTranslation();
  if (asTab) {
    return (
      <Text accessibilityRole="header" className="font-display text-section-lg text-foreground">
        {t('members.tabs.account')}
      </Text>
    );
  }
  return (
    <PageHeader
      title={t('settings.title')}
      backLabel={t('settings.back')}
      fallback="/members/(account)/account"
    />
  );
}

/** The logo and "Version 1.0.0", read from the app's own settings so it is always right. */
export function Version() {
  const { t } = useTranslation();
  const version = Constants.expoConfig?.version ?? '';
  return (
    <View className="items-center gap-sm pt-sm">
      <View className="rounded-sm bg-hero-logo-tile p-hair">
        <Logo size={size.thumb / 2} alt="" />
      </View>
      <Text className="text-caption text-muted">{t('settings.version', { version })}</Text>
    </View>
  );
}
