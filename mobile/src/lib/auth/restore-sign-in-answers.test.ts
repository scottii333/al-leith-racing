// Which answers of our API end a session on coming back to the app, and which only wait; and what
// coming back does while a new password is being saved.
import { AppState, type AppStateStatus } from 'react-native';

import type { ApiAnswer, ApiProblem } from '@/lib/api/client';
import { checkPassAgain } from '@/lib/api/lost-pass';
import { getSession } from '@/lib/session';

const mockChange = jest.fn();
jest.mock('@/lib/auth/cognito-password', () => ({ changePasswordWithCognito: () => mockChange() }));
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
jest.mock('@/lib/auth/new-install', () => ({ withoutEarlierInstall: (kept: unknown) => kept }));
jest.mock('expo-secure-store', () => ({ deleteItemAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('@/lib/config', () => ({ apiUrl: 'https://api.example.com' }));

// Loaded after the mocks above, so the sign-in code talks to the fake Cognito and API.
const { changePassword, restoreSignIn, signOut } =
  jest.requireActual<typeof import('./index')>('./index');

const admin = { id: 'p1', fullName: 'Angel Scott De Leon', role: 'system_admin', status: 'active' };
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

function comingBack() {
  const watch = jest.spyOn(AppState, 'addEventListener');
  return async () => {
    const onChange = watch.mock.calls.at(-1)?.[1] as (state: AppStateStatus) => void;
    onChange('background');
    onChange('active');
    await settle();
  };
}

describe('what our API says when asked who this is does', () => {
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

describe('while a new password gives the phone a new pass', () => {
  /** Signed in, with a password change that waits for `finish`. */
  async function changing() {
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    mockGet.mockResolvedValue(found(admin));
    await restoreSignIn();
    let finish = (_: string) => undefined as void;
    mockChange.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    return { answer: changePassword('old', 'new'), finish };
  }

  it('the cancelled old pass does not end the session, and counts again afterwards', async () => {
    const backOnScreen = comingBack();
    const { answer, finish } = await changing();
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-out' });
    await backOnScreen();
    finish('changed');
    await expect(answer).resolves.toBe('changed');
    expect(getSession()).toMatchObject({ role: 'system_admin' });
    await backOnScreen();
    expect(getSession()).toBeUndefined();
  });

  it('a sign-out wins: the new pass is thrown away too', async () => {
    const { answer, finish } = await changing();
    await signOut();
    mockCognito.signOutOfCognito.mockClear();
    finish('changed');
    await answer;
    expect(mockCognito.signOutOfCognito).toHaveBeenCalledTimes(1);
    expect(getSession()).toBeUndefined();
  });
});

describe('a call that had no pass to send', () => {
  /** Signed in as the admin; from here on Cognito answers this about the pass. */
  async function signedInThen(kept: object) {
    mockCognito.keptSignIn.mockResolvedValueOnce({ kind: 'signed-in', userId: 'sub' });
    mockGet.mockResolvedValue(found(admin));
    await restoreSignIn();
    mockCognito.keptSignIn.mockResolvedValue(kept);
  }

  it('ends the session at once when Cognito cancelled the pass, without waiting for the next opening', async () => {
    await signedInThen({ kind: 'signed-out' });
    await checkPassAgain();
    expect(getSession()).toBeUndefined();
  });

  it.each(['offline', 'signed-in'])('keeps the session when the pass is %s', async (kind) => {
    await signedInThen({ kind, userId: 'sub' });
    await checkPassAgain();
    expect(getSession()).toMatchObject({ role: 'system_admin' });
  });

  it('keeps the session while a new password is being saved, when the old pass is cancelled on purpose', async () => {
    await signedInThen({ kind: 'signed-out' });
    let done = (_: string) => {};
    mockChange.mockReturnValue(new Promise((resolve) => (done = resolve)));
    const change = changePassword('old', 'new');
    await checkPassAgain();
    expect(getSession()).toMatchObject({ role: 'system_admin' });
    done('changed');
    await change;
  });

  it('keeps the session of someone who signed in while Cognito was asked', async () => {
    await signedInThen({ kind: 'signed-out' });
    let answer = (_: object) => {};
    mockCognito.keptSignIn.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    const check = checkPassAgain();
    await settle();
    await signOut();
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    await restoreSignIn();
    answer({ kind: 'signed-out' });
    await check;
    expect(getSession()).toMatchObject({ role: 'system_admin' });
  });
});
