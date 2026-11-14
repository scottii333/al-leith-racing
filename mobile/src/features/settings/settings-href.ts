import type { Href } from 'expo-router';

import type { Session } from '@/lib/session';

/** The person's Settings page: the Account tab itself for owners and the admin, the gear page under a trainer's Account (decision 0038). */
export function settingsHref(session: Session | undefined): Href {
  return session?.role === 'trainer' ? '/members/(account)/settings' : '/members/(account)/account';
}
