import { NativeTabs } from 'expo-router/native-tabs';
import { StatusBar } from 'expo-status-bar';

import { tabIcons } from '@/constants/tab-icons';
import { tabBarDirection, useTabBarColors } from '@/hooks/use-tab-bar-colors';
import { useScheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/**
 * The bottom bar is drawn by the phone, so it is real Liquid Glass on iPhone and the Material bar
 * on Android. Icons only, but screen readers still say each name (docs/navigation.md).
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  const scheme = useScheme();
  const tabBarColors = useTabBarColors();

  return (
    <>
      {/* Dark clock and battery on the light page (and the reverse in dark mode). The welcome screen made them white, and Android does not switch back by itself. */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <NativeTabs
        minimizeBehavior="never"
        labelVisibilityMode="unlabeled"
        {...tabBarColors}
        {...tabBarDirection}
      >
        {/* Home draws its own strip at the top and handles the notch itself, so the system must not add space there too. */}
        <NativeTabs.Trigger
          name="home"
          disableAutomaticContentInsets
          accessibilityLabel={t('tabs.home')}
        >
          <NativeTabs.Trigger.Icon {...tabIcons.home} />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="team" accessibilityLabel={t('tabs.team')}>
          <NativeTabs.Trigger.Icon {...tabIcons.team} />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="achievements" accessibilityLabel={t('tabs.achievements')}>
          <NativeTabs.Trigger.Icon {...tabIcons.wins} />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
        {/* On iPhone with iOS 26 the search tab is drawn as its own round button beside the bar. */}
        <NativeTabs.Trigger name="search" role="search" accessibilityLabel={t('tabs.search')}>
          <NativeTabs.Trigger.Icon {...tabIcons.search} />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
      </NativeTabs>
    </>
  );
}
