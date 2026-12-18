import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';

import { capsuleIcon, FloatingTabBar } from '@/components/navigation/floating-tab-bar';
import { TabBarShrinkProvider } from '@/components/navigation/tab-bar-shrink';
import { type TabPicture, tabIcons } from '@/constants/tab-icons';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useScheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/**
 * The public menu on both phones: one capsule drawn by the app, icons only (each still named for
 * screen readers), that shrinks while the page scrolls down (decision 0061).
 */
/** Each tab's pictures, by route name: the app's capsule and Apple's own bar both use them. */
const PICTURES: Record<string, TabPicture> = {
  home: tabIcons.home,
  team: tabIcons.team,
  achievements: tabIcons.wins,
  'sign-in-tab': tabIcons.account,
};

export default function TabsLayout() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const scheme = useScheme();

  return (
    <TabBarShrinkProvider>
      {/* The welcome screen made the clock white, and Android does not switch it back by itself. */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Tabs
        tabBar={(props) => <FloatingTabBar {...props} pictures={PICTURES} />}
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
              openScreen('/sign-in');
            },
          }}
        />
      </Tabs>
    </TabBarShrinkProvider>
  );
}
