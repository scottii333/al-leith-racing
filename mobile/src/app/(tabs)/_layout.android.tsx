import { useRouter } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';

import { capsuleIcon, FloatingTabBar } from '@/components/navigation/floating-tab-bar';
import { tabIcons } from '@/constants/tab-icons';
import { useScheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/**
 * Android's public menu: the floating capsule, icons only, each still named for screen readers
 * (decision 0053). iPhone keeps the system's Liquid Glass bar in `_layout.tsx`.
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  const router = useRouter();
  const scheme = useScheme();

  return (
    <>
      {/* The welcome screen made the clock white, and Android does not switch it back by itself. */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Tabs
        tabBar={(props) => <FloatingTabBar {...props} />}
        screenOptions={{ headerShown: false }}
      >
        <Tabs.Screen
          name="home"
          options={{
            tabBarAccessibilityLabel: t('tabs.home'),
            tabBarIcon: capsuleIcon(tabIcons.home),
          }}
        />
        <Tabs.Screen
          name="team"
          options={{
            tabBarAccessibilityLabel: t('tabs.team'),
            tabBarIcon: capsuleIcon(tabIcons.team),
          }}
        />
        <Tabs.Screen
          name="achievements"
          options={{
            tabBarAccessibilityLabel: t('tabs.achievements'),
            tabBarIcon: capsuleIcon(tabIcons.wins),
          }}
        />
        {/* The tap opens the full-screen Sign in instead, so the tab people were on stays chosen. */}
        <Tabs.Screen
          name="sign-in-tab"
          options={{
            tabBarAccessibilityLabel: t('tabs.signIn'),
            tabBarIcon: capsuleIcon(tabIcons.account),
          }}
          listeners={{
            tabPress: (event) => {
              event.preventDefault();
              router.push('/sign-in');
            },
          }}
        />
      </Tabs>
    </>
  );
}
