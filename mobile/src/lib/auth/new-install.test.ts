// A sign-in must not survive deleting the app, and must survive a normal update (issue #551).
import { Platform } from 'react-native';

import type { ApiAnswer } from '@/lib/api/client';
import type { KeptSignIn } from '@/lib/auth/cognito';
import { getSession } from '@/lib/session';

const INSTALLED = 1_797_000_000_000;
const HOUR = 3_600_000;

/** The phone: plain storage is empty after an install, secure storage is not. */
const mockPhone = {
  plain: new Map<string, string>(),
  secure: new Map<string, string>(),
  installedAt: undefined as number | undefined,
  storageBroken: false,
};
let mockKept: KeptSignIn = { kind: 'signed-out' };
const mockCognito = {
  signInWithCognito: jest.fn(),
  keptSignIn: jest.fn(() => Promise.resolve(mockKept)),
  signOutOfCognito: jest.fn(),
};
const mockGet = jest.fn<Promise<ApiAnswer>, [string]>();

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: {
    getItemSync: (key: string) => {
      if (mockPhone.storageBroken) throw new Error('storage is broken');
      return mockPhone.plain.get(key) ?? null;
    },
    setItemSync: (key: string, value: string) => {
      if (mockPhone.storageBroken) throw new Error('storage is broken');
      mockPhone.plain.set(key, value);
    },
  },
}));
jest.mock('expo-secure-store', () => ({
  getItemAsync: (key: string) => Promise.resolve(mockPhone.secure.get(key) ?? null),
  deleteItemAsync: (key: string) => Promise.resolve(void mockPhone.secure.delete(key)),
}));
jest.mock('expo-file-system', () => ({
  Paths: { document: { info: () => ({ creationTime: mockPhone.installedAt }) } },
}));
jest.mock('@/lib/api/client', () => ({ createApiClient: () => mockGet }));
jest.mock('@/lib/auth/cognito', () => mockCognito);
jest.mock('@/lib/config', () => ({ apiUrl: 'https://api.example.com' }));

// Loaded after the mocks above, so the sign-in code talks to the fake phone.
const { biometricUnlockIsOn, nobodyIsSignedIn, restoreSignIn } =
  jest.requireActual<typeof import('./index')>('./index');

const trainer = { id: 'p2', fullName: 'Karl Burke', role: 'trainer', status: 'active' };
const typedAt = (passwordTypedAt?: number): KeptSignIn => ({
  kind: 'signed-in',
  userId: 'sub',
  passwordTypedAt,
});
const lookedAt = () => mockPhone.plain.has('auth.install-looked-at');

beforeEach(async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  // An empty phone first, so no test starts with the session of the one before.
  mockKept = { kind: 'signed-out' };
  await restoreSignIn();
  jest.clearAllMocks();
  mockGet.mockResolvedValue({ ok: true, data: trainer });
  mockCognito.signOutOfCognito.mockImplementation(async () => {
    mockKept = { kind: 'signed-out' };
  });
  mockPhone.plain.clear();
  mockPhone.secure = new Map([
    ['biometric-unlock.on', 'p2'],
    ['biometric-unlock.key', 'unlock'],
    ['biometric-unlock.asked', 'p2'],
    ['alr.push.install-key', 'kept'],
  ]);
  mockPhone.installedAt = INSTALLED;
  mockPhone.storageBroken = false;
});

afterEach(() => jest.restoreAllMocks());

describe('opening the app after it was deleted and installed again', () => {
  beforeEach(() => {
    mockKept = typedAt(INSTALLED - HOUR);
  });

  it('is signed out, with the pass cancelled and Face ID off', async () => {
    await restoreSignIn();
    expect(getSession()).toBeUndefined();
    expect(mockGet).not.toHaveBeenCalled();
    expect(mockCognito.signOutOfCognito).toHaveBeenCalledTimes(1);
    await expect(biometricUnlockIsOn()).resolves.toBe(false);
    await expect(nobodyIsSignedIn()).resolves.toBe(true);
  });

  it('keeps only the key that lets this phone tell our server about itself again', async () => {
    await restoreSignIn();
    expect([...mockPhone.secure.keys()]).toEqual(['alr.push.install-key']);
  });

  it('opens nothing while the old pass cannot be removed, and tries again next time', async () => {
    mockCognito.signOutOfCognito.mockResolvedValue(undefined);
    await restoreSignIn();
    expect(getSession()).toBeUndefined();
    expect(lookedAt()).toBe(false);
    await restoreSignIn();
    expect(mockCognito.signOutOfCognito).toHaveBeenCalledTimes(2);
  });

  it('decides later when opened offline', async () => {
    mockKept = { kind: 'offline' };
    await restoreSignIn();
    expect(getSession()).toBeUndefined();
    expect(lookedAt()).toBe(false);
    mockKept = typedAt(INSTALLED - HOUR);
    await restoreSignIn();
    expect(getSession()).toBeUndefined();
    expect(mockCognito.signOutOfCognito).toHaveBeenCalledTimes(1);
  });

  it('turns off a leftover Face ID when the old pass had already run out', async () => {
    mockKept = { kind: 'signed-out' };
    await restoreSignIn();
    await expect(biometricUnlockIsOn()).resolves.toBe(false);
    expect(lookedAt()).toBe(true);
  });

  it.each([
    ['the pass does not say when the password was typed', () => (mockKept = typedAt())],
    ['the phone does not say when it was installed', () => (mockPhone.installedAt = undefined)],
  ])('asks for the password when %s', async (_, make) => {
    make();
    await restoreSignIn();
    expect(getSession()).toBeUndefined();
  });
});

describe('opening the app after a normal update', () => {
  beforeEach(() => {
    mockKept = typedAt(INSTALLED + HOUR);
  });

  it('stays signed in, with Face ID as it was', async () => {
    await restoreSignIn();
    expect(getSession()).toMatchObject({ userId: 'p2' });
    expect(mockCognito.signOutOfCognito).not.toHaveBeenCalled();
    await expect(biometricUnlockIsOn()).resolves.toBe(true);
    expect(lookedAt()).toBe(true);
  });

  it('stays signed in when plain storage cannot be read or written', async () => {
    mockPhone.storageBroken = true;
    await restoreSignIn();
    await restoreSignIn();
    expect(getSession()).toMatchObject({ userId: 'p2' });
    expect(mockCognito.signOutOfCognito).not.toHaveBeenCalled();
  });
});

it('looks once per install, so a phone moved from a backup later stays signed in', async () => {
  mockKept = typedAt(INSTALLED + HOUR);
  await restoreSignIn();
  mockPhone.installedAt = INSTALLED + 2 * HOUR;
  await restoreSignIn();
  expect(getSession()).toMatchObject({ userId: 'p2' });
});

it('changes nothing on Android, which removes the pass with the app', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  mockKept = typedAt(INSTALLED - HOUR);
  await restoreSignIn();
  expect(getSession()).toMatchObject({ userId: 'p2' });
});
