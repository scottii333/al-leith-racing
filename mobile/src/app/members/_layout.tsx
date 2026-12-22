import { type Href, Redirect, usePathname, usePreventRemove, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { BackHandler, Platform } from 'react-native';

import { CommunityRulesScreen } from '@/features/community-rules/community-rules-screen';
import { useAppLocked } from '@/features/launch/app-lock';
import { linkInTab } from '@/features/launch/link-tab';
import { isRestoringSignIn, openWhenSignedIn } from '@/features/launch/start-up';
import { FaceIdQuestion } from '@/features/members/face-id-question';
import { PushQuestion } from '@/features/members/push-question';
import { isMembersStart, memberTabs } from '@/features/members/member-tabs';
import { MembersNavigator } from '@/features/members/members-navigator';
import { newUpdateHref } from '@/features/new-post/new-update-href';
import { useOpenScreen } from '@/hooks/use-open-screen';
import { useScheme } from '@/hooks/use-theme';
import { mustAgreeToRules, useSession } from '@/lib/session';

/**
 * The signed-in area: Updates, Races, then a + for trainers or Trainers for owners and the admin,
 * Horses and Account (decisions 0027 and 0045). The menu itself is `MembersNavigator`, the same
 * floating menu as the public pages (decision 0069).
 */
export default function MembersLayout() {
  // With Face ID on, a link straight into this area must still pass the unlock screen first.
  return useAppLocked() ? <Redirect href="/" /> : <MembersTabs />;
}

function MembersTabs() {
  const scheme = useScheme();
  const session = useSession();
  const openScreen = useOpenScreen();
  const segments = useSegments();
  const pathname = usePathname();
  // The push question waits for the Face ID question, so two questions never stand on top of each other.
  const [faceIdDone, setFaceIdDone] = useState(false);
  // Android's Back on Updates closes the app, as on any tab root, instead of showing the public Home or Welcome.
  // Not while the rules show: their Sign out must leave this area, and they handle Back themselves.
  const atStart = session !== undefined && !mustAgreeToRules(session) && isMembersStart(segments);
  usePreventRemove(atStart, () => {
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
      {/* The rules stand in for the whole area, so nothing of it loads before the person agrees (R23). */}
      {mustAgreeToRules(session) ? (
        <CommunityRulesScreen />
      ) : (
        <>
          {/* Mounted only once the rules are agreed, so the question never shows over them. */}
          <FaceIdQuestion onDone={() => setFaceIdDone(true)} />
          <PushQuestion ready={faceIdDone} />
          <MembersNavigator
            tabs={tabs}
            onNewUpdate={() => {
              // The menu stays visible over New update and Edit update; a tap must not cover the draft.
              const here = segments.at(-1);
              const writing = here === 'new-post' || here === 'edit-update';
              if (!writing) openScreen(newUpdateHref(segments));
            }}
          />
        </>
      )}
    </>
  );
}
