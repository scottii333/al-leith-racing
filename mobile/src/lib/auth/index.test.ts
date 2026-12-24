import * as SecureStore from 'expo-secure-store';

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
const mockChange = jest.fn();

jest.mock('@/lib/auth/cognito', () => mockCognito);
jest.mock('@/lib/auth/new-install', () => ({ withoutEarlierInstall: (kept: unknown) => kept }));
jest.mock('@/lib/auth/cognito-password', () => ({
  changePasswordWithCognito: (...args: unknown[]) => mockChange(...args),
}));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(() => Promise.resolve(null)),
  deleteItemAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/config', () => ({ apiUrl: 'https://api.example.com' }));

// Loaded after the mocks above, so the sign-in code talks to the fake Cognito and API.
const {
  changePassword,
  finishSignIn,
  restoreSignIn,
  setNewPassword,
  signIn,
  signOut,
  turnOnBiometricUnlockHere,
} = jest.requireActual<typeof import('./index')>('./index');

const admin = { id: 'p1', fullName: 'Angel Scott De Leon', role: 'system_admin', status: 'active' };
const trainer = { id: 'p2', fullName: 'Karl Burke', role: 'trainer', status: 'active' };
const found = (data: unknown): ApiAnswer => ({ ok: true, data });
const problem = (kind: ApiProblem): ApiAnswer => ({ ok: false, problem: kind });

beforeEach(async () => {
  await signOut();
  jest.clearAllMocks();
});

describe('signIn', () => {
  it('asks our API who it is after Cognito says yes, and uses that role', async () => {
    mockCognito.signInWithCognito.mockResolvedValue('signed-in');
    mockGet.mockResolvedValue(found(admin));
    await expect(signIn('appdev@example.com', 'secret')).resolves.toBeUndefined();
    expect(mockGet).toHaveBeenCalledWith('/me');
    expect(getSession()).toEqual({
      role: 'system_admin',
      fullName: 'Angel Scott De Leon',
      userId: 'p1',
      rulesToAccept: false,
    });
  });

  it.each([
    'wrong-details',
    'too-many',
    'network',
    'unavailable',
    'new-password',
    'reset-password',
  ])('passes on Cognito\'s "%s" without asking our API', async (answer) => {
    mockCognito.signInWithCognito.mockResolvedValue(answer);
    await expect(signIn('a@example.com', 'x')).resolves.toBe(answer);
    expect(mockGet).not.toHaveBeenCalled();
    expect(getSession()).toBeUndefined();
  });

  it.each([
    ['an account without a profile', problem('signed-out'), 'no-access'],
    ['a refusal that says nothing about access', problem('refused'), 'unavailable'],
    ['an account our API cannot find', problem('not-found'), 'no-access'],
    ['an answer of conflict', problem('conflict'), 'unavailable'],
    ['a profile with no access yet (R2)', found({ ...admin, role: 'user' }), 'no-access'],
    ['no internet', problem('network'), 'network'],
    ['a pass that could not be renewed offline', problem('no-pass'), 'network'],
    ['our API being down', problem('unavailable'), 'unavailable'],
  ])('keeps out %s and throws the Cognito pass away', async (_, answer, expected) => {
    mockCognito.signInWithCognito.mockResolvedValue('signed-in');
    mockGet.mockResolvedValue(answer);
    await expect(signIn('a@example.com', 'x')).resolves.toBe(expected);
    expect(getSession()).toBeUndefined();
    expect(mockCognito.signOutOfCognito).toHaveBeenCalled();
  });
});

describe('setNewPassword and finishSignIn', () => {
  it('signs an invited person in once their new password is saved', async () => {
    mockCognito.setNewPasswordWithCognito.mockResolvedValue('signed-in');
    mockGet.mockResolvedValue(found(trainer));
    await expect(setNewPassword('a-long-new-password')).resolves.toBeUndefined();
    expect(getSession()).toEqual({
      role: 'trainer',
      fullName: 'Karl Burke',
      userId: 'p2',
      rulesToAccept: false,
    });
  });

  it.each([problem('network'), problem('unavailable'), problem('signed-out')])(
    'says the password is saved when our API gives no session after Cognito kept it (%o)',
    async (answer) => {
      mockCognito.setNewPasswordWithCognito.mockResolvedValue('signed-in');
      mockGet.mockResolvedValue(answer);
      await expect(setNewPassword('a-long-new-password')).resolves.toBe('saved');
      expect(getSession()).toBeUndefined();
    },
  );

  it('passes on why Cognito refused the new password', async () => {
    mockCognito.setNewPasswordWithCognito.mockResolvedValue('time-up');
    await expect(setNewPassword('x')).resolves.toBe('time-up');
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('ends an earlier session when our API gives none, so nobody is left in', async () => {
    mockCognito.signInWithCognito.mockResolvedValue('signed-in');
    mockGet.mockResolvedValue(found(admin));
    await signIn('appdev@example.com', 'secret');
    mockGet.mockRejectedValue(new Error('broken'));
    await expect(finishSignIn()).resolves.toBe('network');
    expect(getSession()).toBeUndefined();
  });
});

describe('changePassword', () => {
  it('hands both passwords to Cognito and keeps the session as it is', async () => {
    mockCognito.signInWithCognito.mockResolvedValue('signed-in');
    mockGet.mockResolvedValue(found(admin));
    await signIn('appdev@example.com', 'secret');
    mockChange.mockResolvedValue('changed');
    await expect(changePassword('secret', 'a-longer-new-secret')).resolves.toBe('changed');
    expect(mockChange).toHaveBeenCalledWith('secret', 'a-longer-new-secret');
    expect(mockCognito.signOutOfCognito).not.toHaveBeenCalled();
    expect(getSession()?.userId).toBe('p1');
  });

  it('passes on why Cognito refused', async () => {
    mockChange.mockResolvedValue('wrong-current');
    await expect(changePassword('x', 'y')).resolves.toBe('wrong-current');
  });
});

describe('signOut', () => {
  it('ends the session and cancels the Cognito pass', async () => {
    mockCognito.signInWithCognito.mockResolvedValue('signed-in');
    mockGet.mockResolvedValue(found(admin));
    await signIn('appdev@example.com', 'secret');
    await signOut();
    expect(getSession()).toBeUndefined();
    expect(mockCognito.signOutOfCognito).toHaveBeenCalled();
  });

  it('turns Face ID off after the pass is cancelled, so a phone closed in between stays locked', async () => {
    await signOut();
    const cancelled = mockCognito.signOutOfCognito.mock.invocationCallOrder[0] ?? 0;
    const faceIdOff = jest.mocked(SecureStore.deleteItemAsync).mock.invocationCallOrder[0] ?? 0;
    expect(cancelled).toBeGreaterThan(0);
    expect(faceIdOff).toBeGreaterThan(cancelled);
  });
});

describe('Face ID belongs to the person who turned it on (issue #185)', () => {
  const faceIdOwner = (owner: string | null) =>
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue(owner);

  it.each([
    ['another person signs in', 'someone-else', true],
    ['the same person signs in again', 'p1', false],
    ['an older switch has no name', 'yes', true],
    ['it is off', null, false],
  ])('when %s, turns it off: %s', async (_, owner, turnsOff) => {
    faceIdOwner(owner);
    mockCognito.signInWithCognito.mockResolvedValue('signed-in');
    mockGet.mockResolvedValue(found(admin));
    await expect(signIn('appdev@example.com', 'secret')).resolves.toBeUndefined();
    expect(jest.mocked(SecureStore.deleteItemAsync).mock.calls.length > 0).toBe(turnsOff);
  });

  it("turns it off when the app restores someone else's pass, after a sign-in cut short", async () => {
    faceIdOwner('someone-else');
    mockCognito.keptSignIn.mockResolvedValue({ kind: 'signed-in', userId: 'sub' });
    mockGet.mockResolvedValue(found(admin));
    await restoreSignIn();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalled();
  });

  it('turns it off before the new session starts, so a lock on screen cannot open it', async () => {
    faceIdOwner('someone-else');
    let sessionWhenTurnedOff: unknown = 'not turned off';
    jest.mocked(SecureStore.deleteItemAsync).mockImplementation(async () => {
      sessionWhenTurnedOff = getSession();
    });
    mockCognito.signInWithCognito.mockResolvedValue('signed-in');
    mockGet.mockResolvedValue(found(admin));
    await signIn('appdev@example.com', 'secret');
    expect(sessionWhenTurnedOff).toBeUndefined();
  });

  it('cannot be turned on without a signed-in person', async () => {
    await signOut();
    await expect(turnOnBiometricUnlockHere('Turn on')).resolves.toBe('cancelled');
  });
});
