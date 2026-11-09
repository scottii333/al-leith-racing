import { Redirect } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { StatusBar } from 'expo-status-bar';

import { useAndroidTabColors } from '@/hooks/use-android-tab-colors';
import { useScheme, useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { useSession } from '@/lib/session';

/**
 * The signed-in area for members and owners: Home, Races, Horses and Account. See docs/members-area.md.
 * Real sign-in needs our server, so until then only the development build can open it.
 */
export default function MembersLayout() {
  const { t } = useTranslation();
  const theme = useTheme();
  const scheme = useScheme();
  const androidColors = useAndroidTabColors();
  const session = useSession();

  // A released app has no way in yet, and nobody gets in without signing in first, so a link to
  // this area goes back to the public app.
  if (!__DEV__ || !session) return <Redirect href="/home" />;

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <NativeTabs
        tintColor={theme.primary}
        minimizeBehavior="never"
        labelVisibilityMode="labeled"
        {...androidColors}
      >
        {/* Every tab draws its own header and handles the notch itself. */}
        <NativeTabs.Trigger name="(home)" disableAutomaticContentInsets>
          <NativeTabs.Trigger.Icon sf="house" md="home" />
          <NativeTabs.Trigger.Label>{t('members.tabs.home')}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="races" disableAutomaticContentInsets>
          <NativeTabs.Trigger.Icon sf="calendar" md="event" />
          <NativeTabs.Trigger.Label>{t('members.tabs.races')}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(horses)" disableAutomaticContentInsets>
          <NativeTabs.Trigger.Icon sf="figure.equestrian.sports" md="pets" />
          <NativeTabs.Trigger.Label>{t('members.tabs.horses')}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(account)" disableAutomaticContentInsets>
          <NativeTabs.Trigger.Icon sf="person.crop.circle" md="account_circle" />
          <NativeTabs.Trigger.Label>{t('members.tabs.account')}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    </>
  );
}
