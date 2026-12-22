import { getLocales } from 'expo-localization';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { resolveLanguage } from '@/i18n';
import { registerPhone, unregisterPhone } from '@/lib/api/devices';
import { getLanguageChoice } from '@/lib/language-choice';

import {
  forgetThisPhone,
  type PermissionState,
  type PushParts,
  type RegisterResult,
  registerThisPhone,
} from './push-registration';

function stateOf(status: Notifications.NotificationPermissionsStatus): PermissionState {
  if (status.granted) return 'granted';
  return status.canAskAgain ? 'undetermined' : 'denied';
}

/** The real phone and our real server behind `push-registration.ts`. */
const livePushParts: PushParts = {
  isIphone: Platform.OS === 'ios',
  permission: async () => stateOf(await Notifications.getPermissionsAsync()),
  ask: async () => stateOf(await Notifications.requestPermissionsAsync()),
  address: async () => {
    const token = await Notifications.getDevicePushTokenAsync();
    return token.type === 'ios' && typeof token.data === 'string' ? token.data : undefined;
  },
  language: () => resolveLanguage(getLanguageChoice(), getLocales()[0]?.languageCode),
  register: registerPhone,
  unregister: unregisterPhone,
};

/** Tells our server about this iPhone, asking the person first when `mayAsk` and they never answered. */
export const registerPhoneForPush = (signedIn: boolean, mayAsk: boolean): Promise<RegisterResult> =>
  registerThisPhone(signedIn, mayAsk, livePushParts);

/** Asks our server to forget this iPhone; call it while the person is still signed in. */
export const forgetPhoneForPush = (signedIn: boolean): Promise<boolean> =>
  forgetThisPhone(signedIn, livePushParts);
