import { Tabs } from 'expo-router/js-tabs';

import { capsuleIcon, FloatingTabBar } from '@/components/navigation/floating-tab-bar';
import { TabBarShrinkProvider } from '@/components/navigation/tab-bar-shrink';
import { plusTabIcon, type TabPicture, tabIcons } from '@/constants/tab-icons';
import type { MemberTab } from '@/features/members/member-tabs';
import { useScheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { useUnseenUpdates } from '@/lib/api/updates-seen';

import { updatesTab } from './updates-tab';

export type MembersNavigatorProps = {
  /** The tabs this person gets, from `memberTabs`. */
  tabs: MemberTab[];
  /** A tap on the trainers' +. */
  onNewUpdate: () => void;
};

/** The trainers' +: the same picture whether or not its tab is chosen, since it never stays chosen. */
function plusPicture(picture: ReturnType<typeof plusTabIcon>): TabPicture {
  return {
    src: { default: picture.src, selected: picture.src },
    renderingMode: picture.renderingMode,
  };
}

/**
 * The members' menu: the same floating menu as the public pages, on both phones and every role
 * (decision 0069). Icons only, each name kept for screen readers.
 */
export function MembersNavigator({ tabs, onNewUpdate }: MembersNavigatorProps) {
  const { t, language } = useTranslation();
  // Owners and the admin only: for a trainer the count is never asked, so the tab has no number.
  const updates = updatesTab(useUnseenUpdates(), language);
  const plus = plusPicture(plusTabIcon(useScheme()));
  const pictures: Record<string, TabPicture> = {
    '(home)': tabIcons.updates,
    '(races)': tabIcons.races,
    'new-update': plus,
    '(trainers)': tabIcons.team,
    '(horses)': tabIcons.horses,
    '(account)': tabIcons.account,
  };

  return (
    <TabBarShrinkProvider>
      <Tabs
        tabBar={(props) => <FloatingTabBar {...props} pictures={pictures} />}
        screenOptions={{ headerShown: false }}
      >
        <Tabs.Screen
          name="(home)"
          options={{
            // The app's menu hides its red number from screen readers, so its name says it; Apple's bar reads its own.
            title: t('members.tabs.home'),
            tabBarAccessibilityLabel: updates.label,
            tabBarBadge: updates.badge,
            tabBarIcon: capsuleIcon(tabIcons.updates),
          }}
        />
        <Tabs.Screen
          name="(races)"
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
        {/* Owners and the admin only, in the trainers' + place: every trainer, and their profiles. */}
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
    </TabBarShrinkProvider>
  );
}
