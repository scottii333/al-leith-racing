/** How long "Send a new code" waits after a code is sent (owner's choice, design A, 2026-12-16). */
export const RESEND_WAIT_SECONDS = 60;

/**
 * Whole seconds left before a new code may be asked for, 0 when it may. Counted from the moment
 * the code was sent, so time spent outside the app counts too.
 */
export function secondsLeft(sentAt: number | undefined, now: number): number {
  if (sentAt === undefined) return 0;
  const left = Math.ceil((sentAt + RESEND_WAIT_SECONDS * 1000 - now) / 1000);
  // A phone clock set back must never show more than one full wait.
  return Math.min(Math.max(left, 0), RESEND_WAIT_SECONDS);
}

/** The wait as minutes and seconds, such as "0:42" or "1:00". */
export function formatWait(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
