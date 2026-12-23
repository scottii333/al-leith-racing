import { type Href, router } from 'expo-router';

import { getSession } from '@/lib/session';

import { isAppCovered } from './app-lock';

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
  // The tap or link came from outside the app, so the in-app tap lock must not drop it.
  // eslint-disable-next-line no-restricted-syntax
  if (page && getSession()) router.push(page);
}

/** A link's page inside the app, without the scheme or website in front of it. */
export function pageOfLink(link: string): string {
  return link.replace(/^https?:\/\/[^/]+/i, '').replace(/^[a-z][a-z0-9+.-]*:\/\//i, '/');
}
