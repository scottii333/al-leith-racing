import { Redirect, usePreventRemove, useRouter, useSegments } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { StatusBar } from 'expo-status-bar';
import { BackHandler, Platform } from 'react-native';

import { useAppLocked } from '@/features/launch/app-lock';
import { isMembersStart, memberTabs } from '@/features/members/member-tabs';
import { newUpdateHref } from '@/features/new-post/new-update-href';
import { useTabBarColors } from '@/hooks/use-tab-bar-colors';
import { useScheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { useSession } from '@/lib/session';

/**
 * The signed-in area: Updates, Races, then a + for trainers or Trainers for owners and the admin,
 * Horses and Account (decisions 0027 and 0045). Icons only; each tab keeps its name for screen
 * readers (docs/members-area.md).
 */
export default function MembersLayout() {
  // With Face ID on, a link straight into this area must still pass the unlock screen first.
  return useAppLocked() ? <Redirect href="/" /> : <MembersTabs />;
}

function MembersTabs() {
  const { t } = useTranslation();
  const scheme = useScheme();
  const tabBarColors = useTabBarColors();
  const session = useSession();
  const router = useRouter();
  const segments = useSegments();
  // Android's Back on Updates closes the app, as on any tab root, instead of showing the public Home or Welcome.
  usePreventRemove(session !== undefined && isMembersStart(segments), () => {
    if (Platform.OS === 'android') BackHandler.exitApp();
  });

  // Nobody gets in without signing in first, so a link to this area goes back to the public app.
  if (!session) return <Redirect href="/home" />;
  const tabs = memberTabs(session);

  return (
    <>
      {/* Dark clock on the light pages; a photo or navy top sets white while it shows (FocusedStatusBar). */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <NativeTabs minimizeBehavior="never" labelVisibilityMode="unlabeled" {...tabBarColors}>
        {/* Every tab draws its own header and handles the notch itself. */}
        <NativeTabs.Trigger
          name="(home)"
          disableAutomaticContentInsets
          accessibilityLabel={t('members.tabs.home')}
        >
          <NativeTabs.Trigger.Icon sf="play.rectangle.on.rectangle" md="video_library" />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger
          name="races"
          disableAutomaticContentInsets
          accessibilityLabel={t('members.tabs.races')}
        >
          <NativeTabs.Trigger.Icon sf="calendar" md="event" />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
        {/* Trainers only. "disabled" stops the phone selecting it, so a tap opens New update and the tab they were on stays chosen. */}
        {/* Not "prominent": on iOS 27 that moves the + out of the middle, and the owner approved it in the middle. */}
        <NativeTabs.Trigger
          name="new-update"
          hidden={!tabs.includes('new-update')}
          disabled
          accessibilityLabel={t('members.newPost')}
          listeners={{ tabPress: () => router.push(newUpdateHref(segments)) }}
        >
          <NativeTabs.Trigger.Icon sf="plus.circle.fill" md="add_box" />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
        {/* Owners and the admin only, in the trainers' + place: every trainer, and their profiles. */}
        <NativeTabs.Trigger
          name="(trainers)"
          hidden={!tabs.includes('trainers')}
          disableAutomaticContentInsets
          accessibilityLabel={t('members.tabs.trainers')}
        >
          <NativeTabs.Trigger.Icon sf="person.2" md="groups" />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger
          name="(horses)"
          disableAutomaticContentInsets
          accessibilityLabel={t('members.tabs.horses')}
        >
          {/* Google's icon set has no horse, so Android uses our own horse head (approved by the owner). */}
          <NativeTabs.Trigger.Icon
            sf="figure.equestrian.sports"
            src={require('../../assets/icons/horse-tab.png')}
          />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger
          name="(account)"
          disableAutomaticContentInsets
          accessibilityLabel={t('members.tabs.account')}
        >
          <NativeTabs.Trigger.Icon sf="person.crop.circle" md="account_circle" />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
      </NativeTabs>
    </>
  );
}
