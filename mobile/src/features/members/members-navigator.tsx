import { NativeTabs } from 'expo-router/native-tabs';

import { plusTabIcon, tabIcon } from '@/constants/tab-icons';
import type { MemberTab } from '@/features/members/member-tabs';
import { useTabBarColors } from '@/hooks/use-tab-bar-colors';
import { useScheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

export type MembersNavigatorProps = {
  /** The tabs this person gets, from `memberTabs`. */
  tabs: MemberTab[];
  /** A tap on the trainers' +. */
  onNewUpdate: () => void;
};

/**
 * The members' menu on iPhone, drawn by the phone in Liquid Glass with icons only and each name kept
 * for screen readers; Android has its own capsule in `members-navigator.android.tsx`.
 */
export function MembersNavigator({ tabs, onNewUpdate }: MembersNavigatorProps) {
  const { t } = useTranslation();
  const scheme = useScheme();
  const tabBarColors = useTabBarColors();

  return (
    <NativeTabs minimizeBehavior="never" labelVisibilityMode="unlabeled" {...tabBarColors}>
      {/* Every tab draws its own header and handles the notch itself. */}
      <NativeTabs.Trigger
        name="(home)"
        disableAutomaticContentInsets
        accessibilityLabel={t('members.tabs.home')}
      >
        <NativeTabs.Trigger.Icon {...tabIcon('updates', scheme)} />
        <NativeTabs.Trigger.Label hidden />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger
        name="races"
        disableAutomaticContentInsets
        accessibilityLabel={t('members.tabs.races')}
      >
        <NativeTabs.Trigger.Icon {...tabIcon('races', scheme)} />
        <NativeTabs.Trigger.Label hidden />
      </NativeTabs.Trigger>
      {/* Trainers only. "disabled" stops the phone selecting it, so a tap opens New update and the tab they were on stays chosen. */}
      {/* Not "prominent": on iOS 27 that moves the + out of the middle, and the owner approved it in the middle. */}
      <NativeTabs.Trigger
        name="new-update"
        hidden={!tabs.includes('new-update')}
        disabled
        accessibilityLabel={t('members.newPost')}
        listeners={{ tabPress: onNewUpdate }}
      >
        <NativeTabs.Trigger.Icon {...plusTabIcon(scheme)} />
        <NativeTabs.Trigger.Label hidden />
      </NativeTabs.Trigger>
      {/* Owners and the admin only, in the trainers' + place: every trainer, and their profiles. */}
      <NativeTabs.Trigger
        name="(trainers)"
        hidden={!tabs.includes('trainers')}
        disableAutomaticContentInsets
        accessibilityLabel={t('members.tabs.trainers')}
      >
        <NativeTabs.Trigger.Icon {...tabIcon('team', scheme)} />
        <NativeTabs.Trigger.Label hidden />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger
        name="(horses)"
        disableAutomaticContentInsets
        accessibilityLabel={t('members.tabs.horses')}
      >
        <NativeTabs.Trigger.Icon {...tabIcon('horses', scheme)} />
        <NativeTabs.Trigger.Label hidden />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger
        name="(account)"
        disableAutomaticContentInsets
        accessibilityLabel={t('members.tabs.account')}
      >
        <NativeTabs.Trigger.Icon {...tabIcon('account', scheme)} />
        <NativeTabs.Trigger.Label hidden />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
