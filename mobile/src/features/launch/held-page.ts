import { type Href, router } from 'expo-router';

import { closeOverMembers, type ScreenStack } from '@/lib/close-over-members';
import { getSession } from '@/lib/session';

import { isAppCovered } from './app-lock';

type AppScreens = {
  current: { getRootState: () => ScreenStack | undefined } | null;
  dispatch: (action: NonNullable<ReturnType<typeof closeOverMembers>>) => void;
};

let screens: AppScreens | undefined;

/** The app's first layout hands over its screens, because a page here is opened from outside them. */
export function setAppScreens(app: AppScreens) {
  screens = app;
}

/** Opens a page asked for from outside the app, in the members' area already open if it is one of its pages. */
export function openFromOutside(page: Href) {
  const path = typeof page === 'string' ? page : page.pathname;
  const close = closeOverMembers(path, screens?.current?.getRootState());
  if (close) screens?.dispatch(close);
  // The tap or link came from outside the app, so the in-app tap lock must not drop it.
  // eslint-disable-next-line no-restricted-syntax
  router.push(page);
}

/** A page asked for while the app was locked; a screen opened then would sit above the lock. */
let held: Href | undefined;

export function holdPage(page: Href) {
  held = page;
}

export function dropHeldPage() {
  held = undefined;
}

/** Opens the held page once nothing is locking the app; a person who signed out never gets it. */
export function releaseHeldPage() {
  // Still covered, for example after a short look at another app: the page keeps waiting.
  if (isAppCovered()) return;
  const page = held;
  held = undefined;
  if (page && getSession()) openFromOutside(page);
}

/** A link's page inside the app, without the scheme or website in front of it. */
export function pageOfLink(link: string): string {
  return link.replace(/^https?:\/\/[^/]+/i, '').replace(/^[a-z][a-z0-9+.-]*:\/\//i, '/');
}
