import {
  type Href,
  Redirect,
  usePathname,
  usePreventRemove,
  useRouter,
  useSegments,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BackHandler, Platform } from 'react-native';

import { useAppLocked } from '@/features/launch/app-lock';
import { linkInTab } from '@/features/launch/link-tab';
import { isRestoringSignIn, openWhenSignedIn } from '@/features/launch/start-up';
import { isMembersStart, memberTabs } from '@/features/members/member-tabs';
import { MembersNavigator } from '@/features/members/members-navigator';
import { newUpdateHref } from '@/features/new-post/new-update-href';
import { useScheme } from '@/hooks/use-theme';
import { useSession } from '@/lib/session';

/**
 * The signed-in area: Updates, Races, then a + for trainers or Trainers for owners and the admin,
 * Horses and Account (decisions 0027 and 0045). The menu itself is `MembersNavigator`: Liquid Glass
 * on iPhone, the floating capsule on Android (decision 0053).
 */
export default function MembersLayout() {
  // With Face ID on, a link straight into this area must still pass the unlock screen first.
  return useAppLocked() ? <Redirect href="/" /> : <MembersTabs />;
}

function MembersTabs() {
  const scheme = useScheme();
  const session = useSession();
  const router = useRouter();
  const segments = useSegments();
  const pathname = usePathname();
  // Android's Back on Updates closes the app, as on any tab root, instead of showing the public Home or Welcome.
  usePreventRemove(session !== undefined && isMembersStart(segments), () => {
    if (Platform.OS === 'android') BackHandler.exitApp();
  });

  if (!session && isRestoringSignIn()) {
    // On a slow network the kept pass may still be read: the page waits on Welcome and opens after.
    openWhenSignedIn(linkInTab(pathname) as Href);
    return <Redirect href="/" />;
  }
  // Nobody gets in without signing in first, so a link to this area goes back to the public app.
  if (!session) return <Redirect href="/home" />;
  const tabs = memberTabs(session);

  return (
    <>
      {/* Dark clock on the light pages; a photo or navy top sets white while it shows (FocusedStatusBar). */}
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <MembersNavigator
        tabs={tabs}
        onNewUpdate={() => {
          // On Android the menu stays visible over New update; a second tap must not cover the draft.
          if (segments.at(-1) !== 'new-post') router.push(newUpdateHref(segments));
        }}
      />
    </>
  );
}
