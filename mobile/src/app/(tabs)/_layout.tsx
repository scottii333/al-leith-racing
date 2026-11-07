import { NativeTabs } from 'expo-router/native-tabs';
import { StatusBar } from 'expo-status-bar';

import { useAndroidTabColors } from '@/hooks/use-android-tab-colors';
import { useScheme, useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/**
 * The bar at the bottom. The phone draws it, so on iPhone it is the real Liquid Glass
 * and on Android it is the Material bar. See docs/navigation.md.
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  const theme = useTheme();
  const scheme = useScheme();
  const androidColors = useAndroidTabColors();

  return (
    <>
      {/* Dark clock and battery on the light page (and the reverse in dark mode). The welcome screen made them white, and Android does not switch back by itself. */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <NativeTabs
        tintColor={theme.primary}
        minimizeBehavior="never"
        labelVisibilityMode="labeled"
        {...androidColors}
      >
        {/* Home draws its own strip at the top and handles the notch itself, so the system must not add space there too. */}
        <NativeTabs.Trigger name="home" disableAutomaticContentInsets>
          <NativeTabs.Trigger.Icon sf="house" md="home" />
          <NativeTabs.Trigger.Label>{t('tabs.home')}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="team">
          <NativeTabs.Trigger.Icon sf="person.2" md="groups" />
          <NativeTabs.Trigger.Label>{t('tabs.team')}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="achievements">
          <NativeTabs.Trigger.Icon sf="trophy" md="emoji_events" />
          <NativeTabs.Trigger.Label>{t('tabs.achievements')}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        {/* On iPhone with iOS 26 the search tab is drawn as its own round button beside the bar. */}
        <NativeTabs.Trigger name="search" role="search">
          <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
          <NativeTabs.Trigger.Label>{t('tabs.search')}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    </>
  );
}
