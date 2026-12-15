import { Tabs } from 'expo-router/js-tabs';

import { capsuleIcon, FloatingTabBar } from '@/components/navigation/floating-tab-bar';
import { plusTabIcon, tabIcons } from '@/constants/tab-icons';
import type { MembersNavigatorProps } from '@/features/members/members-navigator';
import { useScheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/**
 * The members' menu on Android: the floating capsule (decision 0053). Same tabs, order and names as
 * the iPhone menu in `members-navigator.tsx`.
 */
export function MembersNavigator({ tabs, onNewUpdate }: MembersNavigatorProps) {
  const { t } = useTranslation();
  const plusPicture = plusTabIcon(useScheme()).src;
  const plus = { src: { default: plusPicture, selected: plusPicture } };

  return (
    <Tabs tabBar={(props) => <FloatingTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen
        name="(home)"
        options={{
          tabBarAccessibilityLabel: t('members.tabs.home'),
          tabBarIcon: capsuleIcon(tabIcons.updates),
        }}
      />
      <Tabs.Screen
        name="races"
        options={{
          tabBarAccessibilityLabel: t('members.tabs.races'),
          tabBarIcon: capsuleIcon(tabIcons.races),
        }}
      />
      {/* Trainers only. The tap opens New update instead, so the tab they were on stays chosen. */}
      <Tabs.Screen
        name="new-update"
        options={{
          hidden: !tabs.includes('new-update'),
          tabBarAccessibilityLabel: t('members.newPost'),
          tabBarIcon: capsuleIcon(plus, true),
        }}
        listeners={{
          tabPress: (event) => {
            event.preventDefault();
            onNewUpdate();
          },
        }}
      />
      <Tabs.Screen
        name="(trainers)"
        options={{
          hidden: !tabs.includes('trainers'),
          tabBarAccessibilityLabel: t('members.tabs.trainers'),
          tabBarIcon: capsuleIcon(tabIcons.team),
        }}
      />
      <Tabs.Screen
        name="(horses)"
        options={{
          tabBarAccessibilityLabel: t('members.tabs.horses'),
          tabBarIcon: capsuleIcon(tabIcons.horses),
        }}
      />
      <Tabs.Screen
        name="(account)"
        options={{
          tabBarAccessibilityLabel: t('members.tabs.account'),
          tabBarIcon: capsuleIcon(tabIcons.account),
        }}
      />
    </Tabs>
  );
}
