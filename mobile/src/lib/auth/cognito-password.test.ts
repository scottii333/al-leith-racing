import {
  CognitoAuthError,
  InvalidPasswordException,
  NotAuthorizedException,
  TooManyRequestsException,
  UserNotFoundException,
  UserUnAuthenticatedException,
} from 'amazon-cognito-identity-js';

const mockCognito = {
  fetchAuthSession: jest.fn(),
  updatePassword: jest.fn(),
  getCurrentUser: jest.fn(),
  signOut: jest.fn(),
};
const mockOnlyHere = jest.fn();

jest.mock('@/lib/auth/cognito', () => ({
  ...jest.requireActual<object>('./cognito'),
  getAuth: () => mockCognito,
}));
jest.mock('@/lib/auth/only-this-phone', () => ({
  signInOnlyHere: (...args: unknown[]) => mockOnlyHere(...args),
}));
jest.mock('react-native-get-random-values', () => ({}));
jest.mock('expo-secure-store', () => ({}));
jest.mock('@/lib/config', () => ({ cognitoConfig: undefined }));

// Loaded after the mocks above, so the code talks to a fake Cognito.
const { changePasswordRefusal, changePasswordWithCognito } =
  jest.requireActual<typeof import('./cognito-password')>('./cognito-password');

const named = (name: string, message = name) => new CognitoAuthError(message, name);
const offline = named('NetworkError');

beforeEach(() => {
  jest.clearAllMocks();
  mockCognito.fetchAuthSession.mockResolvedValue({ tokens: { accessToken: 'pass' } });
  mockCognito.updatePassword.mockResolvedValue(undefined);
  mockCognito.getCurrentUser.mockResolvedValue({
    username: 'cognito-id',
    signInDetails: { loginId: 'a@example.com' },
  });
  mockOnlyHere.mockResolvedValue('signed-in');
});

describe('changePasswordWithCognito', () => {
  it('sends both passwords to Cognito and says "changed", keeping the member signed in', async () => {
    await expect(changePasswordWithCognito('old-pass-word', 'new-pass-word')).resolves.toBe(
      'changed',
    );
    expect(mockCognito.updatePassword).toHaveBeenCalledWith({
      oldPassword: 'old-pass-word',
      newPassword: 'new-pass-word',
    });
    expect(mockCognito.signOut).not.toHaveBeenCalled();
  });

  it('then leaves only this phone signed in, with the email that was typed', async () => {
    await changePasswordWithCognito('old-pass-word', 'new-pass-word');
    expect(mockOnlyHere).toHaveBeenCalledWith('a@example.com', 'new-pass-word');
    mockCognito.getCurrentUser.mockResolvedValue({ username: 'cognito-id' });
    await changePasswordWithCognito('old-pass-word', 'new-pass-word');
    expect(mockOnlyHere).toHaveBeenLastCalledWith('cognito-id', 'new-pass-word');
  });

  it('never says a changed password was not changed, whatever comes after it', async () => {
    mockOnlyHere.mockResolvedValue('others-stay');
    await expect(changePasswordWithCognito('a', 'b')).resolves.toBe('others-stay');
    mockOnlyHere.mockResolvedValue('signed-out');
    await expect(changePasswordWithCognito('a', 'b')).resolves.toBe('sign-in-again');
    mockCognito.getCurrentUser.mockRejectedValueOnce(new Error('storage busy'));
    await expect(changePasswordWithCognito('a', 'b')).resolves.toBe('others-stay');
  });

  it('signs nobody out when the password was not changed', async () => {
    mockCognito.updatePassword.mockRejectedValueOnce(offline);
    await expect(changePasswordWithCognito('a', 'b')).resolves.toBe('network');
    expect(mockOnlyHere).not.toHaveBeenCalled();
  });

  it('says "signed-out" when there is no pass, without sending any password', async () => {
    mockCognito.fetchAuthSession.mockResolvedValue({});
    await expect(changePasswordWithCognito('a', 'b')).resolves.toBe('signed-out');
    mockCognito.fetchAuthSession.mockRejectedValueOnce(new UserUnAuthenticatedException());
    await expect(changePasswordWithCognito('a', 'b')).resolves.toBe('signed-out');
    expect(mockCognito.updatePassword).not.toHaveBeenCalled();
  });

  it('never mistakes a pass that cannot be renewed for a wrong current password', async () => {
    // Renewing the pass fails with the same name Cognito uses for a wrong password.
    mockCognito.fetchAuthSession.mockRejectedValueOnce(
      new NotAuthorizedException('Refresh Token has expired'),
    );
    await expect(changePasswordWithCognito('a', 'b')).resolves.toBe('signed-out');
    expect(mockCognito.updatePassword).not.toHaveBeenCalled();
  });

  it('says "network" when the pass cannot be renewed offline, and "unavailable" for an app fault', async () => {
    mockCognito.fetchAuthSession.mockRejectedValueOnce(offline);
    await expect(changePasswordWithCognito('a', 'b')).resolves.toBe('network');
    mockCognito.fetchAuthSession.mockRejectedValueOnce(new Error('module missing'));
    await expect(changePasswordWithCognito('a', 'b')).resolves.toBe('unavailable');
  });

  it('names a wrong current password', async () => {
    mockCognito.updatePassword.mockRejectedValueOnce(
      new NotAuthorizedException('Incorrect username or password.'),
    );
    await expect(changePasswordWithCognito('wrong', 'new-pass-word')).resolves.toBe(
      'wrong-current',
    );
  });

  it('never returns or logs a password, whatever Cognito says', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockCognito.updatePassword.mockRejectedValueOnce(new Error('secret-old secret-new'));
    const answer = await changePasswordWithCognito('secret-old', 'secret-new');
    expect(answer).toBe('unavailable');
    for (const spy of [log, warn, error]) expect(spy).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  it('says "unavailable" when this build has no Cognito settings', async () => {
    jest.resetModules();
    jest.doMock('@/lib/auth/cognito', () => ({
      ...jest.requireActual<object>('./cognito'),
      getAuth: () => undefined,
    }));
    const { changePasswordWithCognito: noCognito } =
      jest.requireActual<typeof import('./cognito-password')>('./cognito-password');
    await expect(noCognito('a', 'b')).resolves.toBe('unavailable');
  });
});

describe('changePasswordRefusal', () => {
  const cases: [string, unknown, string][] = [
    [
      'wrong current password',
      new NotAuthorizedException('Incorrect username or password.'),
      'wrong-current',
    ],
    [
      'locked after many wrong passwords',
      new NotAuthorizedException('Password attempts exceeded'),
      'too-many',
    ],
    ['pass that ran out', new NotAuthorizedException('Access Token has expired'), 'signed-out'],
    [
      'pass that was cancelled',
      new NotAuthorizedException('Access Token has been revoked'),
      'signed-out',
    ],
    ['account the admin disabled', new NotAuthorizedException('User is disabled.'), 'signed-out'],
    [
      'password rules',
      new InvalidPasswordException('Password did not conform with policy'),
      'weak',
    ],
    ['password used before', named('PasswordHistoryPolicyViolationException'), 'refused'],
    ['a value Cognito did not accept', named('InvalidParameterException'), 'refused'],
    ['limit exceeded', named('LimitExceededException'), 'too-many'],
    ['too many requests', new TooManyRequestsException(), 'too-many'],
    ['too many failed attempts', named('TooManyFailedAttemptsException'), 'too-many'],
    ['network', named('NetworkError'), 'network'],
    ['timeout', named('RequestTimeoutError'), 'network'],
    ['no signed-in user', new UserUnAuthenticatedException(), 'signed-out'],
    ['account removed', new UserNotFoundException('User does not exist.'), 'signed-out'],
    ['another Cognito answer', named('InternalErrorException'), 'unavailable'],
    ['a fault inside the app', new Error('module missing'), 'unavailable'],
    ['something that is not an error', 'oops', 'unavailable'],
  ];

  it.each(cases)('%s', (_label, error, answer) => {
    expect(changePasswordRefusal(error)).toBe(answer);
  });
});
