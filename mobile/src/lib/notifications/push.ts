import { getLocales } from 'expo-localization';
import * as Notifications from 'expo-notifications';
import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';

import { resolveLanguage } from '@/i18n';
import { registerPhone, unregisterPhone } from '@/lib/api/devices';
import { nobodyIsSignedIn } from '@/lib/auth';
import { getLanguageChoice } from '@/lib/language-choice';
import { getSession } from '@/lib/session';
import { duringSystemPrompt } from '@/lib/system-prompt';

import { type AskedStore, takePushQuestion } from './push-question';
import {
  createPhoneRegistrar,
  type PermissionState,
  type PushParts,
  type RegisterResult,
} from './push-registration';

function stateOf(status: Notifications.NotificationPermissionsStatus): PermissionState {
  if (status.granted) return 'granted';
  return status.canAskAgain ? 'undetermined' : 'denied';
}

const HELD_KEY = 'push-member-phone';

/** A plain note, not private: it only says that our server may still have to be told to forget this phone. */
const memberHeld: PushParts['memberHeld'] = {
  get: () => {
    try {
      return Storage.getItemSync(HELD_KEY) !== null;
    } catch {
      return false;
    }
  },
  set: (held) => {
    try {
      if (held) Storage.setItemSync(HELD_KEY, 'yes');
      else Storage.removeItemSync(HELD_KEY);
    } catch {
      // Without the note only the later retry is missed; registering itself must still work.
    }
  },
};

/** The real phone and our real server behind `push-registration.ts`. */
const livePushParts: PushParts = {
  isIphone: Platform.OS === 'ios',
  nobodySignedIn: nobodyIsSignedIn,
  permission: async () => stateOf(await Notifications.getPermissionsAsync()),
  ask: async () => stateOf(await duringSystemPrompt(() => Notifications.requestPermissionsAsync())),
  address: async () => {
    const token = await Notifications.getDevicePushTokenAsync();
    return token.type === 'ios' && typeof token.data === 'string' ? token.data : undefined;
  },
  language: () => resolveLanguage(getLanguageChoice(), getLocales()[0]?.languageCode),
  register: registerPhone,
  unregister: unregisterPhone,
  memberHeld,
};

const registrar = createPhoneRegistrar(livePushParts);

/** Whose phone this is, so a new person on the same phone is told to our server again. */
const whoNow = () => getSession()?.userId ?? 'visitor';

/** Tells our server about this iPhone, asking the person first when `mayAsk` and they never answered. */
export const registerPhoneForPush = (signedIn: boolean, mayAsk: boolean): Promise<RegisterResult> =>
  registrar.register(signedIn, whoNow(), mayAsk);

/** For the rows a person taps: someone browsing the public pages may still be signed in, and the phone stays theirs. */
export const registerThisPhone = (mayAsk: boolean): Promise<RegisterResult> =>
  registerPhoneForPush(getSession() !== undefined, mayAsk);

/** Asks our server to forget this iPhone; call it while the person is still signed in. */
export const forgetPhoneForPush = (signedIn: boolean): Promise<boolean> =>
  registrar.forget(signedIn);

const askedStore: AskedStore = {
  has: (key) => Storage.getItemSync(key) !== null,
  save: (key) => Storage.setItemSync(key, 'yes'),
};

/** True once per person on this phone, when the app should show its own "Get notifications?" first. */
export async function takePushQuestionFor(profileId: string): Promise<boolean> {
  if (!livePushParts.isIphone) return false;
  try {
    return takePushQuestion(
      profileId,
      { isIphone: true, permission: await livePushParts.permission() },
      askedStore,
    );
  } catch {
    return false;
  }
}

/** What the phone's permission is now, or nothing when this is not an iPhone. */
export async function currentPushPermission(): Promise<PermissionState | undefined> {
  if (!livePushParts.isIphone) return undefined;
  try {
    return await livePushParts.permission();
  } catch {
    return undefined;
  }
}

/** Runs `listener` with the new address when Apple gives this phone one; the result stops listening. */
export function onPushAddressChange(listener: (address: string) => void): () => void {
  const subscription = Notifications.addPushTokenListener((token) => {
    if (typeof token.data === 'string') listener(token.data);
  });
  return () => subscription.remove();
}

/** Sends a new address that Apple just gave, without asking Apple for it again. */
export const registerNewPushAddress = (
  address: string,
  signedIn: boolean,
): Promise<RegisterResult> => registrar.addressChanged(address, signedIn, whoNow());
