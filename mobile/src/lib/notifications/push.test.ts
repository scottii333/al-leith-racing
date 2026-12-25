import { endSession, startSession } from '@/lib/session';

import { registerThisPhone } from './push';

const mockAsk = jest.fn(async () => ({ granted: true, canAskAgain: true }));
const mockRegister = jest.fn(async (_phone: unknown, _signedIn: boolean) => true);
jest.mock('expo-notifications', () => ({
  getPermissionsAsync: async () => ({ granted: false, canAskAgain: true }),
  requestPermissionsAsync: () => mockAsk(),
  getDevicePushTokenAsync: async () => ({ type: 'ios', data: 'ab'.repeat(32) }),
}));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));
jest.mock('expo-sqlite/kv-store', () => ({
  getItemSync: () => null,
  setItemSync: () => undefined,
  removeItemSync: () => undefined,
}));
jest.mock('@/lib/api/devices', () => ({
  registerPhone: (phone: unknown, signedIn: boolean) => mockRegister(phone, signedIn),
}));
jest.mock('@/lib/auth', () => ({
  nobodyIsSignedIn: async () => !jest.requireActual('@/lib/session').getSession(),
}));
jest.mock('@/lib/language-choice', () => ({ getLanguageChoice: () => 'en' }));

afterEach(endSession);

// A member who chose "Browse as visitor" at the Face ID screen sees the visitors' row, still signed in.
it('asks and registers the member when they tap a row while browsing the public pages', async () => {
  startSession({ role: 'owner', userId: 'p1' });

  expect(await registerThisPhone(true)).toBe('registered');
  expect(mockAsk).toHaveBeenCalledTimes(1);
  expect(mockRegister).toHaveBeenCalledWith(expect.anything(), true);
});
