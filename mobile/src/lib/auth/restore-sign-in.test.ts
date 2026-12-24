// Staying signed in: the pass kept on the phone, and asking our API again on each return to the app.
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
jest.mock('@/lib/auth/new-install', () => ({ withoutEarlierInstall: (kept: unknown) => kept }));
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

describe('restoreSignIn', () => {
  const comingBack = () => {
    const watch = jest.spyOn(AppState, 'addEventListener');
    return async () => {
      const onChange = watch.mock.calls.at(-1)?.[1] as (state: AppStateStatus) => void;
      onChange('background');
      onChange('active');
      await settle();
    };
  };

  it('signs the person back in from a good pass kept on the phone', async () => {
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    mockGet.mockResolvedValue(found(trainer));
    await restoreSignIn();
    expect(getSession()).toEqual({
      role: 'trainer',
      fullName: 'Karl Burke',
      userId: 'p2',
      rulesToAccept: false,
    });
  });

  it('stays signed out when no pass is kept, without asking our API', async () => {
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-out' });
    await restoreSignIn();
    expect(getSession()).toBeUndefined();
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('signs out an account that was removed since', async () => {
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    mockGet.mockResolvedValue(found({ ...admin, status: 'removed' }));
    await restoreSignIn();
    expect(getSession()).toBeUndefined();
    expect(mockCognito.signOutOfCognito).toHaveBeenCalled();
  });

  it('tries again when the person comes back to an app opened offline', async () => {
    const backOnScreen = comingBack();
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'offline' });
    await restoreSignIn();
    expect(getSession()).toBeUndefined();
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    mockGet.mockResolvedValue(found(admin));
    await backOnScreen();
    expect(getSession()).toMatchObject({ role: 'system_admin' });
  });

  it('keeps the session through a network problem, and picks up a changed role on coming back', async () => {
    const backOnScreen = comingBack();
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    mockGet.mockResolvedValue(found(admin));
    await restoreSignIn();
    mockGet.mockResolvedValue(problem('network'));
    await backOnScreen();
    expect(getSession()).toMatchObject({ role: 'system_admin' });
    mockGet.mockResolvedValue(found({ ...admin, role: 'owner' }));
    await backOnScreen();
    expect(getSession()).toMatchObject({ role: 'owner' });
  });

  it('keeps the session when our API is down, and ends it when our API refuses the pass', async () => {
    const backOnScreen = comingBack();
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    mockGet.mockResolvedValue(found(admin));
    await restoreSignIn();
    mockGet.mockResolvedValue(problem('unavailable'));
    await backOnScreen();
    expect(getSession()).toMatchObject({ role: 'system_admin' });
    mockGet.mockResolvedValue(problem('no-pass'));
    await backOnScreen();
    expect(getSession()).toMatchObject({ role: 'system_admin' });
    mockGet.mockResolvedValue(problem('signed-out'));
    await backOnScreen();
    expect(getSession()).toBeUndefined();
  });

  it('ends the session when our API no longer finds the account on return', async () => {
    const backOnScreen = comingBack();
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    mockGet.mockResolvedValue(found(admin));
    await restoreSignIn();
    expect(getSession()).toBeDefined();
    mockGet.mockResolvedValue(problem('not-found'));
    await backOnScreen();
    expect(getSession()).toBeUndefined();
    expect(mockCognito.signOutOfCognito).toHaveBeenCalled();
  });

  it('does not ask our API again when only the Face ID prompt covered the app', async () => {
    const watch = jest.spyOn(AppState, 'addEventListener');
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    mockGet.mockResolvedValue(found(admin));
    await restoreSignIn();
    mockGet.mockClear();
    const onChange = watch.mock.calls.at(-1)?.[1] as (state: AppStateStatus) => void;
    onChange('inactive');
    onChange('active');
    await settle();
    expect(mockGet).not.toHaveBeenCalled();
  });

  it.each(['before', 'while'])(
    'drops a reload when the person signs out %s our API is asked',
    async (when) => {
      const backOnScreen = comingBack();
      mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
      mockGet.mockResolvedValue(found(admin));
      await restoreSignIn();
      mockGet.mockClear();
      let answerNow: (answer: ApiAnswer) => void = () => undefined;
      mockGet.mockReturnValue(new Promise((resolve) => (answerNow = resolve)));
      const reload = backOnScreen();
      if (when === 'while') await settle();
      expect(mockGet).toHaveBeenCalledTimes(when === 'while' ? 1 : 0);
      await signOut();
      answerNow(found(admin));
      await reload;
      expect(getSession()).toBeUndefined();
    },
  );

  it('ends the session when the kept pass was cancelled', async () => {
    const backOnScreen = comingBack();
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    mockGet.mockResolvedValue(found(admin));
    await restoreSignIn();
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-out' });
    await backOnScreen();
    expect(getSession()).toBeUndefined();
  });
});

describe('a sign-in racing a reload', () => {
  const waiting = () => {
    let answerNow: (answer: ApiAnswer) => void = () => undefined;
    return {
      promise: new Promise<ApiAnswer>((resolve) => (answerNow = resolve)),
      answer: (a: ApiAnswer) => answerNow(a),
    };
  };

  it('keeps nobody in when the person signs out while Sign in waits for our API', async () => {
    mockCognito.signInWithCognito.mockResolvedValue('signed-in');
    const call = waiting();
    mockGet.mockReturnValue(call.promise);
    const signingIn = signIn('appdev@example.com', 'secret');
    await settle();
    await signOut();
    call.answer(found(admin));
    await expect(signingIn).resolves.toBe('network');
    expect(getSession()).toBeUndefined();
  });

  it("never lets an older reload replace the new person's session", async () => {
    const watch = jest.spyOn(AppState, 'addEventListener');
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    mockGet.mockResolvedValue(found(admin));
    await restoreSignIn();
    const reload = waiting();
    mockGet.mockReturnValueOnce(reload.promise).mockResolvedValueOnce(found(trainer));
    const onChange = watch.mock.calls.at(-1)?.[1] as (state: AppStateStatus) => void;
    onChange('background');
    onChange('active');
    await settle();
    mockCognito.signInWithCognito.mockResolvedValue('signed-in');
    await signIn('trainer@example.com', 'secret');
    reload.answer(found(admin));
    await settle();
    expect(getSession()).toEqual({
      role: 'trainer',
      fullName: 'Karl Burke',
      userId: 'p2',
      rulesToAccept: false,
    });
  });
});
