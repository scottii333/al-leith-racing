import type { PhoneLanguage } from '@/lib/api/devices';

export type PermissionState = 'granted' | 'denied' | 'undetermined';

/** What registering needs from the phone and from our server; the real ones are in `push.ts`. */
export type PushParts = {
  isIphone: boolean;
  permission: () => Promise<PermissionState>;
  /** Shows the phone's own question once; a person who already answered is not asked again. */
  ask: () => Promise<PermissionState>;
  /** Apple's push address of this phone, or nothing when the phone has none. */
  address: () => Promise<string | undefined>;
  language: () => PhoneLanguage;
  register: (
    phone: { pushToken: string; language: PhoneLanguage },
    signedIn: boolean,
  ) => Promise<boolean>;
  unregister: (pushToken: string, signedIn: boolean) => Promise<boolean>;
};

export type RegisterResult = 'registered' | 'no-permission' | 'unsupported' | 'failed';

/** Tells our server about this iPhone; only with `mayAsk` does it show the phone's question to a person who never answered. */
export async function registerThisPhone(
  signedIn: boolean,
  mayAsk: boolean,
  parts: PushParts,
): Promise<RegisterResult> {
  if (!parts.isIphone) return 'unsupported';
  try {
    let permission = await parts.permission();
    if (permission === 'undetermined' && mayAsk) permission = await parts.ask();
    if (permission !== 'granted') return 'no-permission';
    const pushToken = await parts.address();
    if (!pushToken) return 'failed';
    const saved = await parts.register({ pushToken, language: parts.language() }, signedIn);
    return saved ? 'registered' : 'failed';
  } catch {
    // A phone that cannot give its address must never stop signing in or out.
    return 'failed';
  }
}

/** Asks our server to forget this phone. Quietly does nothing when the phone never said yes. */
export async function forgetThisPhone(signedIn: boolean, parts: PushParts): Promise<boolean> {
  if (!parts.isIphone) return false;
  try {
    if ((await parts.permission()) !== 'granted') return false;
    const pushToken = await parts.address();
    return pushToken ? await parts.unregister(pushToken, signedIn) : false;
  } catch {
    return false;
  }
}
