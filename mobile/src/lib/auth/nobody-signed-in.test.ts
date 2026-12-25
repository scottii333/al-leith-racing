// When the app may tell our server that no member is on this phone (decision 0114).
import type { ApiAnswer } from '@/lib/api/client';

const mockGet = jest.fn<Promise<ApiAnswer>, [string]>();
const mockCognito = {
  signInWithCognito: jest.fn(),
  keptSignIn: jest.fn(),
  signOutOfCognito: jest.fn(() => Promise.resolve()),
};

jest.mock('@/lib/api/client', () => ({ createApiClient: () => mockGet }));
jest.mock('@/lib/auth/cognito', () => mockCognito);
jest.mock('@/lib/auth/new-install', () => ({ withoutEarlierInstall: (kept: unknown) => kept }));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(() => Promise.resolve(null)),
  deleteItemAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/config', () => ({ apiUrl: 'https://api.example.com' }));

// Loaded after the mocks above, so the sign-in code talks to the fake Cognito and API.
const { nobodyIsSignedIn, signIn, signOut } =
  jest.requireActual<typeof import('./index')>('./index');

const admin = { id: 'p1', fullName: 'Angel Scott De Leon', role: 'system_admin', status: 'active' };

describe('nobodyIsSignedIn', () => {
  // These run in order: a fresh app first, then a sign-in, then a sign-out.
  it('says no while a kept sign-in is still to be restored or cannot be checked', async () => {
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    await expect(nobodyIsSignedIn()).resolves.toBe(false);
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'offline' });
    await expect(nobodyIsSignedIn()).resolves.toBe(false);
  });

  it('says yes when no pass is kept', async () => {
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-out' });
    await expect(nobodyIsSignedIn()).resolves.toBe(true);
  });

  it('says no while a member is signed in, and yes right after they sign out', async () => {
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    mockCognito.signInWithCognito.mockResolvedValue('signed-in');
    mockGet.mockResolvedValue({ ok: true, data: admin });
    await signIn('a@example.com', 'x');
    await expect(nobodyIsSignedIn()).resolves.toBe(false);

    await signOut();
    await expect(nobodyIsSignedIn()).resolves.toBe(true);
  });

  it('says no while the next person is still being signed in', async () => {
    await signOut();
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    let answer: (value: ApiAnswer) => void = () => undefined;
    mockGet.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const signingIn = signIn('a@example.com', 'x');
    await Promise.resolve();

    await expect(nobodyIsSignedIn()).resolves.toBe(false);
    answer({ ok: true, data: admin });
    await signingIn;
  });
});
