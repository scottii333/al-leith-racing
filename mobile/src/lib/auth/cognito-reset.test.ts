import {
  CodeMismatchException,
  CognitoAuthError,
  ExpiredCodeException,
  InvalidPasswordException,
  NotAuthorizedException,
  UserNotFoundException,
} from 'amazon-cognito-identity-js';

const mockCognito = { resetPassword: jest.fn(), confirmResetPassword: jest.fn() };
const mockSignIn = jest.fn();
const mockOnlyHere = jest.fn();

jest.mock('@/lib/auth/cognito', () => ({
  ...jest.requireActual<object>('./cognito'),
  getAuth: () => mockCognito,
  signInWithCognito: (...args: unknown[]) => mockSignIn(...args),
}));
jest.mock('@/lib/auth/only-this-phone', () => ({
  signInOnlyHere: (...args: unknown[]) => mockOnlyHere(...args),
}));
jest.mock('react-native-get-random-values', () => ({}));
jest.mock('expo-secure-store', () => ({}));
jest.mock('@/lib/config', () => ({ cognitoConfig: undefined }));

// Loaded after the mocks above, so the code talks to a fake Cognito.
const { resetPasswordAndSignIn, sendResetCode } =
  jest.requireActual<typeof import('./cognito-reset')>('./cognito-reset');

const offline = new CognitoAuthError('offline', 'NetworkError');

beforeEach(() => jest.clearAllMocks());

describe('sendResetCode', () => {
  it('asks Cognito to email a code', async () => {
    mockCognito.resetPassword.mockResolvedValue({});
    await expect(sendResetCode('a@example.com')).resolves.toBe('sent');
    expect(mockCognito.resetPassword).toHaveBeenCalledWith({ username: 'a@example.com' });
  });

  it('says "sent" for an unknown or inactive account, so emails cannot be tested', async () => {
    for (const error of [
      new UserNotFoundException(),
      new NotAuthorizedException('User password cannot be reset in the current state.'),
      new CognitoAuthError('no verified email', 'InvalidParameterException'),
    ]) {
      mockCognito.resetPassword.mockRejectedValueOnce(error);
      await expect(sendResetCode('who@example.com')).resolves.toBe('sent');
    }
  });

  it('says to wait after too many codes, and names the network when offline', async () => {
    mockCognito.resetPassword.mockRejectedValueOnce(
      new CognitoAuthError('limit', 'LimitExceededException'),
    );
    await expect(sendResetCode('a@example.com')).resolves.toBe('too-many');
    mockCognito.resetPassword.mockRejectedValueOnce(offline);
    await expect(sendResetCode('a@example.com')).resolves.toBe('network');
    // A fault inside the app is neither the network nor "sent" (issue #184).
    mockCognito.resetPassword.mockRejectedValueOnce(new Error('module missing'));
    await expect(sendResetCode('a@example.com')).resolves.toBe('unavailable');
  });
});

describe('resetPasswordAndSignIn', () => {
  beforeEach(() => mockOnlyHere.mockResolvedValue('signed-in'));

  it('sets the new password, then signs in with it on this phone only', async () => {
    mockCognito.confirmResetPassword.mockResolvedValue(undefined);
    mockSignIn.mockResolvedValue('signed-in');
    await expect(resetPasswordAndSignIn('a@example.com', '123456', 'new-pass-word')).resolves.toBe(
      'signed-in',
    );
    expect(mockCognito.confirmResetPassword).toHaveBeenCalledWith({
      username: 'a@example.com',
      confirmationCode: '123456',
      newPassword: 'new-pass-word',
    });
    expect(mockSignIn).toHaveBeenCalledWith('a@example.com', 'new-pass-word');
    expect(mockOnlyHere).toHaveBeenCalledWith('a@example.com', 'new-pass-word');
  });

  it('says so when other phones may still be signed in, or when this one must sign in', async () => {
    mockCognito.confirmResetPassword.mockResolvedValue(undefined);
    mockSignIn.mockResolvedValue('signed-in');
    mockOnlyHere.mockResolvedValue('others-stay');
    await expect(resetPasswordAndSignIn('a@example.com', '123456', 'x')).resolves.toBe(
      'others-stay',
    );
    mockOnlyHere.mockResolvedValue('signed-out');
    await expect(resetPasswordAndSignIn('a@example.com', '123456', 'x')).resolves.toBe('changed');
  });

  it('says the password changed when the sign-in after it does not finish', async () => {
    mockCognito.confirmResetPassword.mockResolvedValue(undefined);
    mockSignIn.mockResolvedValue('network');
    await expect(resetPasswordAndSignIn('a@example.com', '123456', 'new-pass-word')).resolves.toBe(
      'changed',
    );
    expect(mockOnlyHere).not.toHaveBeenCalled();
  });

  it('names a wrong or expired code, a refused password and the network', async () => {
    const cases: [Error, string][] = [
      [new CodeMismatchException(), 'wrong-code'],
      [new ExpiredCodeException(), 'expired-code'],
      [new InvalidPasswordException(), 'weak-password'],
      [new CognitoAuthError('bad text', 'InvalidParameterException'), 'password-refused'],
      [offline, 'network'],
      // A fault inside the app is not the person's connection (issue #184).
      [new Error('module missing'), 'unavailable'],
    ];
    for (const [error, answer] of cases) {
      mockCognito.confirmResetPassword.mockRejectedValueOnce(error);
      await expect(resetPasswordAndSignIn('a@example.com', '000000', 'x')).resolves.toBe(answer);
    }
    expect(mockSignIn).not.toHaveBeenCalled();
  });
});
