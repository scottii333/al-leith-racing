import type { PermissionState } from './push-registration';

/** Where "was this person already asked?" is kept: ordinary phone storage, since it is not private. */
export type AskedStore = { has: (key: string) => boolean; save: (key: string) => void };

const keyOf = (profileId: string) => `push-asked-${profileId}`;

/**
 * True once per person on this phone: an iPhone that never answered the phone's own question, for a
 * person we never asked. Asking spends the one question iOS allows, so it is asked after sign-in,
 * once, and never again (the Settings app is where a "no" is undone).
 */
export function takePushQuestion(
  profileId: string,
  parts: { isIphone: boolean; permission: PermissionState },
  store: AskedStore,
): boolean {
  if (!parts.isIphone || parts.permission !== 'undetermined') return false;
  if (store.has(keyOf(profileId))) return false;
  store.save(keyOf(profileId));
  return true;
}
