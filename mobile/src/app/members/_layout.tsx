import { Redirect, useRouter, useSegments } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { StatusBar } from 'expo-status-bar';

import { newUpdateHref } from '@/features/new-post/new-update-href';
import { useAndroidTabColors } from '@/hooks/use-android-tab-colors';
import { useScheme, useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { postsUpdates, useSession } from '@/lib/session';

/**
 * The signed-in area: Updates, Races, Horses and Account, plus a + for trainers. See docs/members-area.md.
 * The menu shows icons only; each tab keeps its name for screen readers. The role decides what each tab shows (decision 0027).
 */
export default function MembersLayout() {
  const { t } = useTranslation();
  const theme = useTheme();
  const scheme = useScheme();
  const androidColors = useAndroidTabColors();
  const session = useSession();
  const router = useRouter();
  const segments = useSegments();

  // Nobody gets in without signing in first, so a link to this area goes back to the public app.
  if (!session) return <Redirect href="/home" />;

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <NativeTabs
        tintColor={theme.primary}
        minimizeBehavior="never"
        labelVisibilityMode="unlabeled"
        {...androidColors}
      >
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
        <NativeTabs.Trigger
          name="new-update"
          hidden={!postsUpdates(session)}
          disabled
          accessibilityLabel={t('members.newPost')}
          listeners={{ tabPress: () => router.push(newUpdateHref(segments)) }}
        >
          <NativeTabs.Trigger.Icon sf="plus.circle.fill" md="add_box" />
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
