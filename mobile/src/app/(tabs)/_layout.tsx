import { useRouter } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { StatusBar } from 'expo-status-bar';

import { tabIcons } from '@/constants/tab-icons';
import { useTabBarColors } from '@/hooks/use-tab-bar-colors';
import { useScheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/**
 * The iPhone menu is drawn by the phone, real Liquid Glass with icons only and each name kept for
 * screen readers; Android uses the capsule in `_layout.android.tsx` (decision 0053).
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  const router = useRouter();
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
        {/* "disabled" stops the phone selecting it, so a tap opens the full-screen Sign in and the tab people were on stays chosen. */}
        <NativeTabs.Trigger
          name="sign-in-tab"
          disabled
          accessibilityLabel={t('tabs.signIn')}
          listeners={{ tabPress: () => router.push('/sign-in') }}
        >
          <NativeTabs.Trigger.Icon {...tabIcons.account} />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
      </NativeTabs>
    </>
  );
}
