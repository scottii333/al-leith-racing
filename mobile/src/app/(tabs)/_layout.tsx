import { NativeTabs } from 'expo-router/native-tabs';
import { StatusBar } from 'expo-status-bar';

import { useAndroidTabColors } from '@/hooks/use-android-tab-colors';
import { useScheme, useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/**
 * The bar at the bottom. The phone draws it, so on iPhone it is the real Liquid Glass
 * and on Android it is the Material bar. Icons only; screen readers still say each name. See docs/navigation.md.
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
        labelVisibilityMode="unlabeled"
        {...androidColors}
      >
        {/* Home draws its own strip at the top and handles the notch itself, so the system must not add space there too. */}
        <NativeTabs.Trigger
          name="home"
          disableAutomaticContentInsets
          accessibilityLabel={t('tabs.home')}
        >
          <NativeTabs.Trigger.Icon sf="house" md="home" />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="team" accessibilityLabel={t('tabs.team')}>
          <NativeTabs.Trigger.Icon sf="person.2" md="groups" />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="achievements" accessibilityLabel={t('tabs.achievements')}>
          <NativeTabs.Trigger.Icon sf="trophy" md="emoji_events" />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
        {/* On iPhone with iOS 26 the search tab is drawn as its own round button beside the bar. */}
        <NativeTabs.Trigger name="search" role="search" accessibilityLabel={t('tabs.search')}>
          <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
      </NativeTabs>
    </>
  );
}
