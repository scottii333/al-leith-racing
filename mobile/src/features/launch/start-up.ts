import type { Href } from 'expo-router';

import { biometricUnlockIsOn, restoreSignIn } from '@/lib/auth';
import { takeLanguageReload } from '@/lib/language-choice';
import { getSession } from '@/lib/session';

import { setAppLocked } from './app-lock';
import { startRelockWatch } from './relock';

/** The longest the launch picture waits for sign-in to be restored, so a slow network never traps it. */
const RESTORE_TIME_LIMIT_MS = 3000;

let landing: Href = '/members/home';
let restoring = true;

/** True until the first try to sign in from the pass kept on the phone has ended, even past the limit. */
export function isRestoringSignIn(): boolean {
  return restoring;
}

/** Where a signed-in person lands when the app opens: back on Language after a language reload. */
export function signedInLanding(afterLanguageReload: boolean): Href {
  return afterLanguageReload ? '/members/(account)/language' : '/members/home';
}

/** Waits for the work, but never longer than the limit. */
export async function withTimeLimit(work: Promise<void>, ms: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, ms);
  });
  try {
    await Promise.race([work, limit]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Runs before the first screen is drawn: signs the person back in from the pass kept on the phone,
 * so a signed-in person opens straight into the members' area instead of the Welcome screen.
 */
export async function startUp(): Promise<void> {
  const afterLanguageReload = takeLanguageReload();
  landing = signedInLanding(afterLanguageReload);
  restoring = true;
  const restore = restoreSignIn().finally(() => {
    restoring = false;
    // A page kept for a pass that turned out bad is dropped, so the next sign-in starts afresh.
    if (!getSession()) landing = signedInLanding(afterLanguageReload);
  });
  await withTimeLimit(restore, RESTORE_TIME_LIMIT_MS);
  // Read after the restore, which turns off another person's Face ID before the app locks with it.
  const faceIdOn = await biometricUnlockIsOn();
  // A language switch reloads the app mid-use, so it does not ask for Face ID again.
  setAppLocked(faceIdOn && !afterLanguageReload);
  startRelockWatch();
}

/** A page tapped while Face ID is asked for or sign-in is still restored: it opens straight after. */
export function openWhenSignedIn(page: Href) {
  landing = page;
}

export function getSignedInLanding(): Href {
  return landing;
}

/** The page is used once: a later unlock opens the members' home again, not an old notification. */
export function landedAfterSignIn() {
  landing = signedInLanding(false);
}
