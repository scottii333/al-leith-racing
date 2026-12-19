// Which answers of our API end a session on coming back to the app, and which only wait.
import { AppState, type AppStateStatus } from 'react-native';

import type { ApiAnswer, ApiProblem } from '@/lib/api/client';
import { getSession } from '@/lib/session';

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
jest.mock('expo-secure-store', () => ({ deleteItemAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('@/lib/config', () => ({ apiUrl: 'https://api.example.com' }));

// Loaded after the mocks above, so the sign-in code talks to the fake Cognito and API.
const { restoreSignIn, signIn, signOut } = jest.requireActual<typeof import('./index')>('./index');

const admin = { id: 'p1', fullName: 'Angel Scott De Leon', role: 'system_admin', status: 'active' };
const trainer = { id: 'p2', fullName: 'Karl Burke', role: 'trainer', status: 'active' };
const found = (data: unknown): ApiAnswer => ({ ok: true, data });
const problem = (kind: ApiProblem): ApiAnswer => ({ ok: false, problem: kind });

/** Lets the promises started by an event run to the end. */
async function settle() {
  for (let step = 0; step < 10; step += 1) await Promise.resolve();
}

beforeEach(async () => {
  await signOut();
  jest.clearAllMocks();
});

describe('what our API says when asked who this is does', () => {
  const comingBack = () => {
    const watch = jest.spyOn(AppState, 'addEventListener');
    return async () => {
      const onChange = watch.mock.calls.at(-1)?.[1] as (state: AppStateStatus) => void;
      onChange('background');
      onChange('active');
      await settle();
    };
  };

  it('asks once more after a single 401, so one bad answer never signs anyone out', async () => {
    const backOnScreen = comingBack();
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    mockGet.mockResolvedValue(found(admin));
    await restoreSignIn();
    mockGet.mockResolvedValueOnce(problem('signed-out')).mockResolvedValueOnce(found(admin));
    await backOnScreen();
    expect(getSession()).toMatchObject({ role: 'system_admin' });
    expect(mockCognito.signOutOfCognito).not.toHaveBeenCalled();
  });

  it.each(['refused', 'conflict'] as const)(
    'keeps the session and the pass when our API answers %s, which says nothing about access',
    async (kind) => {
      const backOnScreen = comingBack();
      mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
      mockGet.mockResolvedValue(found(admin));
      await restoreSignIn();
      mockGet.mockResolvedValue(problem(kind));
      await backOnScreen();
      expect(getSession()).toMatchObject({ role: 'system_admin' });
      expect(mockCognito.signOutOfCognito).not.toHaveBeenCalled();
    },
  );

  it('cancels the pass when our API refuses it twice in a row', async () => {
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    mockGet.mockResolvedValue(problem('signed-out'));
    await restoreSignIn();
    expect(mockGet).toHaveBeenCalledTimes(2);
    expect(getSession()).toBeUndefined();
    expect(mockCognito.signOutOfCognito).toHaveBeenCalled();
  });
});
