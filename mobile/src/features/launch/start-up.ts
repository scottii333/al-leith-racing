import type { Href } from 'expo-router';

import { restoreSignIn } from '@/lib/auth';
import { takeLanguageReload } from '@/lib/language-choice';

/** The longest the launch picture waits for sign-in to be restored, so a slow network never traps it. */
export const RESTORE_TIME_LIMIT_MS = 3000;

let landing: Href = '/members/home';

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
  landing = signedInLanding(takeLanguageReload());
  await withTimeLimit(restoreSignIn(), RESTORE_TIME_LIMIT_MS);
}

export function getSignedInLanding(): Href {
  return landing;
}
