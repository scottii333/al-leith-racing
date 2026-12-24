import { useNavigation, useRouter } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { StatusBar } from 'expo-status-bar';

import { capsuleIcon, FloatingTabBar } from '@/components/navigation/floating-tab-bar';
import { TabBarShrinkProvider } from '@/components/navigation/tab-bar-shrink';
import { type TabPicture, tabIcons } from '@/constants/tab-icons';
import { leavePublicPages } from '@/features/members/leave-public-pages';
import { claimAppOpen, useOpenScreen } from '@/hooks/use-open-screen';
import { useScheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { useSession } from '@/lib/session';

/**
 * The public menu on both phones: one capsule drawn by the app, icons only (each still named for
 * screen readers), that shrinks while the page scrolls down (decision 0061).
 */
/** Each tab's pictures, by route name: the app's capsule and Apple's own bar both use them. */
const PICTURES: Record<string, TabPicture> = {
  home: tabIcons.home,
  team: tabIcons.team,
  'game-tab': tabIcons.game,
  achievements: tabIcons.wins,
  'sign-in-tab': tabIcons.account,
};

export default function TabsLayout() {
  const { t } = useTranslation();
  const openScreen = useOpenScreen();
  const router = useRouter();
  const rootStack = useNavigation().getParent();
  // A signed-in person who opened the public pages from Updates gets Account here, not Sign in (issue 583).
  const signedIn = useSession() !== undefined;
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
          name="game-tab"
          options={{
            tabBarAccessibilityLabel: t('tabs.game'),
            tabBarIcon: capsuleIcon(tabIcons.game),
          }}
        />
        <Tabs.Screen
          name="achievements"
          options={{
            tabBarAccessibilityLabel: t('tabs.achievements'),
            tabBarIcon: capsuleIcon(tabIcons.wins),
          }}
        />
        {/* The tap opens Sign in (or, when signed in, the members' area) instead, so the tab people were on stays chosen. */}
        <Tabs.Screen
          name="sign-in-tab"
          options={{
            tabBarAccessibilityLabel: signedIn ? t('members.tabs.account') : t('tabs.signIn'),
            tabBarIcon: capsuleIcon(tabIcons.account),
          }}
          listeners={{
            tabPress: (event) => {
              event.preventDefault();
              // A quick double tap must not close the members' page under the public ones too.
              if (!signedIn) openScreen('/sign-in');
              else if (claimAppOpen()) leavePublicPages({ rootStack, replace: router.replace });
            },
          }}
        />
      </Tabs>
    </TabBarShrinkProvider>
  );
}
