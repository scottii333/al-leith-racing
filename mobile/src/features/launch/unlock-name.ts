import type { Session } from '@/lib/session';

/** The name shown under "Welcome back": the person's own name from the stored session, never typed here. */
export function unlockName(session: Session | undefined): string | undefined {
  const name = session?.fullName?.trim();
  return name ? name : undefined;
}
