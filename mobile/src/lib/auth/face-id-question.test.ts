import * as SecureStore from 'expo-secure-store';

import type { ApiAnswer } from '@/lib/api/client';

const mockGet = jest.fn<Promise<ApiAnswer>, [string]>();
const mockCognito = {
  signInWithCognito: jest.fn(),
  setNewPasswordWithCognito: jest.fn(),
  keptSignIn: jest.fn(),
  signOutOfCognito: jest.fn(() => Promise.resolve()),
  passForApi: jest.fn(),
};

jest.mock('@/lib/api/client', () => ({ createApiClient: () => mockGet }));
jest.mock('@/lib/auth/cognito', () => mockCognito);
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(() => Promise.resolve(null)),
  setItemAsync: jest.fn(() => Promise.resolve()),
  canUseBiometricAuthentication: jest.fn(() => true),
  deleteItemAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/config', () => ({ apiUrl: 'https://api.example.com' }));

const { restoreSignIn, setNewPassword, signIn, signOut, takeFaceIdQuestion } =
  jest.requireActual<typeof import('./index')>('./index');

const admin = { id: 'p1', fullName: 'Angel Scott De Leon', role: 'system_admin', status: 'active' };
const found = (data: unknown): ApiAnswer => ({ ok: true, data });

beforeEach(async () => {
  await signOut();
  jest.clearAllMocks();
});

describe('the Face ID question after a password sign-in (decision 0084)', () => {
  let kept: Map<string, string>;

  beforeEach(() => {
    kept = new Map();
    jest.mocked(SecureStore.getItemAsync).mockImplementation(async (key) => kept.get(key) ?? null);
    jest.mocked(SecureStore.setItemAsync).mockImplementation(async (key, value) => {
      kept.set(key, value);
    });
    jest.mocked(SecureStore.deleteItemAsync).mockImplementation(async (key) => {
      kept.delete(key);
    });
    jest.mocked(SecureStore.canUseBiometricAuthentication).mockReturnValue(true);
    mockCognito.signInWithCognito.mockResolvedValue('signed-in');
    mockGet.mockResolvedValue(found(admin));
  });

  it('asks once after a password sign-in, and writes the person down as asked', async () => {
    await signIn('appdev@example.com', 'secret');
    await expect(takeFaceIdQuestion()).resolves.toBe(true);
    expect(kept.get('biometric-unlock.asked')).toBe('p1');
    await expect(takeFaceIdQuestion()).resolves.toBe(false);
  });

  it('asks after Set your password too', async () => {
    mockCognito.setNewPasswordWithCognito.mockResolvedValue('signed-in');
    await setNewPassword('a-new-password-123');
    await expect(takeFaceIdQuestion()).resolves.toBe(true);
  });

  it('does not ask when the app only brings the saved pass back', async () => {
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    await restoreSignIn();
    await expect(takeFaceIdQuestion()).resolves.toBe(false);
  });

  it.each([
    ['the unlock is already on', () => kept.set('biometric-unlock.on', 'p1')],
    ['this person was asked before', () => kept.set('biometric-unlock.asked', 'p1')],
    [
      'the phone has no Face ID or fingerprint set up',
      () => jest.mocked(SecureStore.canUseBiometricAuthentication).mockReturnValue(false),
    ],
  ])('does not ask when %s', async (_, setUp) => {
    setUp();
    await signIn('appdev@example.com', 'secret');
    await expect(takeFaceIdQuestion()).resolves.toBe(false);
  });

  it('asks a different person on the same phone once for themselves', async () => {
    kept.set('biometric-unlock.asked', 'p2');
    await signIn('appdev@example.com', 'secret');
    await expect(takeFaceIdQuestion()).resolves.toBe(true);
    expect(kept.get('biometric-unlock.asked')).toBe('p2,p1');
  });

  it('forgets a question that was never shown when the person signs out', async () => {
    await signIn('appdev@example.com', 'secret');
    await signOut();
    await expect(takeFaceIdQuestion()).resolves.toBe(false);
  });

  it('keeps the note when the person signs out, so the question never comes back', async () => {
    await signIn('appdev@example.com', 'secret');
    await takeFaceIdQuestion();
    await signOut();
    await signIn('appdev@example.com', 'secret');
    await expect(takeFaceIdQuestion()).resolves.toBe(false);
  });
});
