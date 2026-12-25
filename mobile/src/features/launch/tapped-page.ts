import { type Href, router } from 'expo-router';

import { getSession } from '@/lib/session';

import { isAppLocked } from './app-lock';
import { holdPage, openFromOutside } from './held-page';
import { linkInTab } from './link-tab';
import { mustWaitForUnlock } from './relock';
import { isRestoringSignIn, openWhenSignedIn } from './start-up';

/** Opens the page of a tapped notification; the path is already checked to be one of the app's own. */
export function openTappedPage(path: string) {
  // The same tab as a link from outside the app, so Back stays in that tab.
  const page = linkInTab(path) as Href;
  if (mustWaitForUnlock()) return holdPage(page);
  // The lock guards a member's pages, also one whose sign-in is still being read; other pages open or ask to sign in.
  const member = getSession() !== undefined || isRestoringSignIn();
  const locked = isAppLocked() && member && path.startsWith('/members/');
  if (!locked) return openFromOutside(page);
  openWhenSignedIn(page);
  // On the public pages "/" asks for Face ID. A sheet left open closes first, or the unlock page opens inside it.
  if (router.canDismiss()) router.dismissAll();
  // eslint-disable-next-line no-restricted-syntax
  router.navigate('/');
}
