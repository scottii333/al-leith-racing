import { NativeTabs } from 'expo-router/native-tabs';
import { StatusBar } from 'expo-status-bar';

import { tabIcon } from '@/constants/tab-icons';
import { useTabBarColors } from '@/hooks/use-tab-bar-colors';
import { useScheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/**
 * The iPhone menu is drawn by the phone, real Liquid Glass with icons only and each name kept for
 * screen readers; Android uses the capsule in `_layout.android.tsx` (decision 0053).
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  const scheme = useScheme();
  const tabBarColors = useTabBarColors();

  return (
    <>
      {/* Dark clock and battery on the light page (and the reverse in dark mode). The welcome screen made them white, and Android does not switch back by itself. */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <NativeTabs minimizeBehavior="never" labelVisibilityMode="unlabeled" {...tabBarColors}>
        {/* Home draws its own strip at the top and handles the notch itself, so the system must not add space there too. */}
        <NativeTabs.Trigger
          name="home"
          disableAutomaticContentInsets
          accessibilityLabel={t('tabs.home')}
        >
          <NativeTabs.Trigger.Icon {...tabIcon('home', scheme)} />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="team" accessibilityLabel={t('tabs.team')}>
          <NativeTabs.Trigger.Icon {...tabIcon('team', scheme)} />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="achievements" accessibilityLabel={t('tabs.achievements')}>
          <NativeTabs.Trigger.Icon {...tabIcon('wins', scheme)} />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
        {/* On iPhone with iOS 26 the search tab is drawn as its own round button beside the bar. */}
        <NativeTabs.Trigger name="search" role="search" accessibilityLabel={t('tabs.search')}>
          <NativeTabs.Trigger.Icon {...tabIcon('search', scheme)} />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
      </NativeTabs>
    </>
  );
}
