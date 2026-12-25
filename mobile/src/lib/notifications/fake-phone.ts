import type { PermissionState, PushParts } from './push-registration';

/** The push address the fake phone has. */
export const TOKEN = 'cd'.repeat(32);

/** A phone and our server for the tests, with a log of what was said to each. */
export function fakePhone(state: PermissionState, over: Partial<PushParts> = {}) {
  let held = false;
  const log = {
    asked: 0,
    registered: [] as { pushToken: string; language: string; signedIn: boolean }[],
    forgotten: [] as { pushToken: string; signedIn: boolean }[],
  };
  let current = state;
  const parts: PushParts = {
    memberHeld: { get: () => held, set: (next) => void (held = next) },
    isIphone: true,
    nobodySignedIn: async () => true,
    permission: async () => current,
    ask: async () => {
      log.asked += 1;
      current = 'granted';
      return current;
    },
    address: async () => TOKEN,
    language: () => 'ar',
    register: async (p, signedIn) => {
      log.registered.push({ ...p, signedIn });
      return true;
    },
    unregister: async (pushToken, signedIn) => {
      log.forgotten.push({ pushToken, signedIn });
      return true;
    },
    ...over,
  };
  const turnOff = () => void (current = 'denied');
  const turnOn = () => void (current = 'granted');
  return { parts, log, turnOff, turnOn };
}
