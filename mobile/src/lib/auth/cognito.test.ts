import {
  CognitoAuthError,
  InvalidPasswordException,
  SignInRestartRequiredException,
  NotAuthorizedException,
  TooManyRequestsException,
  UserNotFoundException,
  UserUnAuthenticatedException,
} from 'amazon-cognito-identity-js';

const mockCognito = {
  signIn: jest.fn(),
  confirmSignIn: jest.fn(),
  signOut: jest.fn(() => Promise.resolve()),
  getCurrentUser: jest.fn(),
  fetchAuthSession: jest.fn(),
};
// Kept outside the mocks, because clearing the mocks between tests would forget how Cognito was set up.
const mockMadeWith: unknown[][] = [];

jest.mock('react-native-get-random-values', () => ({}));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
jest.mock('amazon-cognito-identity-js', () => ({
  ...jest.requireActual<object>('amazon-cognito-identity-js'),
  CognitoAuth: jest.fn((...args: unknown[]) => {
    mockMadeWith.push(args);
    return mockCognito;
  }),
}));
jest.mock('@/lib/config', () => ({
  cognitoConfig: { userPoolId: 'eu-north-1_Test', clientId: 'client123' },
}));

// Loaded after the mocks above, so the code talks to a fake Cognito.
const {
  keptSignIn,
  newPasswordRefusal,
  passForApi,
  setNewPasswordWithCognito,
  signInRefusal,
  signInWithCognito,
  signOutOfCognito,
} = jest.requireActual<typeof import('./cognito')>('./cognito');

const signedOut = () => Promise.reject(new UserUnAuthenticatedException());
const done = { isSignedIn: true, nextStep: { signInStep: 'DONE' } };
const waiting = (signInStep: string) => ({ isSignedIn: false, nextStep: { signInStep } });

beforeEach(() => {
  jest.clearAllMocks();
  mockCognito.getCurrentUser.mockImplementation(signedOut);
});

describe('signInWithCognito', () => {
  it('signs in when Cognito accepts the password', async () => {
    mockCognito.signIn.mockResolvedValue(done);
    await expect(signInWithCognito('a@example.com', 'right')).resolves.toBe('signed-in');
    expect(mockCognito.signIn).toHaveBeenCalledWith({
      username: 'a@example.com',
      password: 'right',
    });
  });

  it('asks for a new password after an invite', async () => {
    mockCognito.signIn.mockResolvedValue(waiting('CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED'));
    await expect(signInWithCognito('new@example.com', 'temp')).resolves.toBe('new-password');
  });

  it('sends the person to reset their password when an admin asked for it', async () => {
    mockCognito.signIn.mockResolvedValue(waiting('RESET_PASSWORD'));
    await expect(signInWithCognito('a@example.com', 'old')).resolves.toBe('reset-password');
  });

  it('treats any other extra step as a setup mistake, never as signed in', async () => {
    mockCognito.signIn.mockResolvedValue(waiting('CONFIRM_SIGN_IN_WITH_TOTP_CODE'));
    await expect(signInWithCognito('a@example.com', 'x')).resolves.toBe('unavailable');
  });

  it('gives one message for a wrong password and an unknown email', async () => {
    mockCognito.signIn.mockRejectedValueOnce(
      new NotAuthorizedException('Incorrect username or password.'),
    );
    await expect(signInWithCognito('a@example.com', 'wrong')).resolves.toBe('wrong-details');
    mockCognito.signIn.mockRejectedValueOnce(new UserNotFoundException('User does not exist.'));
    await expect(signInWithCognito('who@example.com', 'x')).resolves.toBe('wrong-details');
  });

  it('signs out an earlier person first, so their pass is never mixed in', async () => {
    mockCognito.getCurrentUser.mockResolvedValue({ username: 'earlier', userId: 'old-id' });
    mockCognito.signIn.mockResolvedValue(done);
    await signInWithCognito('a@example.com', 'right');
    expect(mockCognito.signOut).toHaveBeenCalledTimes(1);
    const [signedOutAt] = mockCognito.signOut.mock.invocationCallOrder;
    const [signedInAt] = mockCognito.signIn.mock.invocationCallOrder;
    expect(signedOutAt).toBeLessThan(signedInAt ?? 0);
  });
});

describe('signInRefusal', () => {
  it('says to wait when Cognito has locked the account for a while', () => {
    expect(signInRefusal(new NotAuthorizedException('Password attempts exceeded'))).toBe(
      'too-many',
    );
    expect(signInRefusal(new TooManyRequestsException())).toBe('too-many');
  });

  it('says the network is the problem when Cognito cannot be reached', () => {
    expect(signInRefusal(new CognitoAuthError('offline', 'NetworkError'))).toBe('network');
    expect(signInRefusal(new CognitoAuthError('slow', 'RequestTimeoutError'))).toBe('network');
    expect(signInRefusal(new TypeError('Network request failed'))).toBe('network');
  });

  it('says sign-in is not available for a setup problem', () => {
    expect(signInRefusal(new CognitoAuthError('no polyfill', 'MissingPolyfill'))).toBe(
      'unavailable',
    );
  });
});

describe('keptSignIn', () => {
  it('finds the person from the pass kept on the phone', async () => {
    mockCognito.fetchAuthSession.mockResolvedValue({
      tokens: { accessToken: {} },
      userSub: 'id-1',
    });
    await expect(keptSignIn()).resolves.toEqual({ kind: 'signed-in', userId: 'id-1' });
  });

  it('is signed out when there is no pass, or Cognito cancelled it', async () => {
    mockCognito.fetchAuthSession.mockResolvedValue({ tokens: undefined });
    await expect(keptSignIn()).resolves.toEqual({ kind: 'signed-out' });
    mockCognito.fetchAuthSession.mockRejectedValue(
      new CognitoAuthError('gone', 'TokenRevokedException'),
    );
    await expect(keptSignIn()).resolves.toEqual({ kind: 'signed-out' });
  });

  it('keeps the pass when offline, so it can be tried again later', async () => {
    mockCognito.fetchAuthSession.mockRejectedValue(new CognitoAuthError('offline', 'NetworkError'));
    await expect(keptSignIn()).resolves.toEqual({ kind: 'offline' });
    expect(mockCognito.signOut).not.toHaveBeenCalled();
  });
});

describe('passForApi', () => {
  it('gives the access pass as text for our API', async () => {
    mockCognito.fetchAuthSession.mockResolvedValue({
      tokens: { accessToken: { toString: () => 'access.pass.text' } },
    });
    await expect(passForApi()).resolves.toBe('access.pass.text');
  });

  it('gives nothing when it cannot get a pass', async () => {
    mockCognito.fetchAuthSession.mockRejectedValue(new CognitoAuthError('offline', 'NetworkError'));
    await expect(passForApi()).resolves.toBeUndefined();
  });
});

describe('signOutOfCognito', () => {
  it('never fails, so the person is always signed out on this phone', async () => {
    mockCognito.signOut.mockRejectedValueOnce(new CognitoAuthError('offline', 'NetworkError'));
    await expect(signOutOfCognito()).resolves.toBeUndefined();
  });
});

describe('where the pass is kept', () => {
  it('uses the phone secure storage, split into small pieces, and no other storage', async () => {
    mockCognito.fetchAuthSession.mockResolvedValue({ tokens: undefined });
    await keptSignIn();
    const [config, storage, tabSync] = mockMadeWith[0] as [
      { tokenStorage: { setItem: (key: string, value: string) => Promise<void> } },
      unknown,
      unknown,
    ];
    expect(storage).toBeUndefined();
    expect(tabSync).toBe(false);
    await config.tokenStorage.setItem('refreshToken', 'x'.repeat(1850));
    const SecureStore = jest.requireMock<{ setItemAsync: jest.Mock }>('expo-secure-store');
    // Two pieces of the long pass plus their count, all in secure storage.
    expect(SecureStore.setItemAsync).toHaveBeenCalledTimes(3);
  });
});

describe('setNewPasswordWithCognito', () => {
  it('signs in once the invited person has chosen a password', async () => {
    mockCognito.confirmSignIn.mockResolvedValue({
      isSignedIn: true,
      nextStep: { signInStep: 'DONE' },
    });
    await expect(setNewPasswordWithCognito('a-long-new-password')).resolves.toBe('signed-in');
    expect(mockCognito.confirmSignIn).toHaveBeenCalledWith({
      challengeResponse: 'a-long-new-password',
    });
  });

  it('never counts an unfinished answer as signed in', async () => {
    mockCognito.confirmSignIn.mockResolvedValue(waiting('CONFIRM_SIGN_IN_WITH_TOTP_CODE'));
    await expect(setNewPasswordWithCognito('a-long-new-password')).resolves.toBe('unavailable');
  });

  it('says when Cognito refuses the password', async () => {
    mockCognito.confirmSignIn.mockRejectedValue(new InvalidPasswordException('Password too short'));
    await expect(setNewPasswordWithCognito('short')).resolves.toBe('weak-password');
  });
});

describe('newPasswordRefusal', () => {
  it('says the time ran out when the waiting step is gone or expired', () => {
    expect(newPasswordRefusal(new CognitoAuthError('no sign-in', 'SignInException'))).toBe(
      'time-up',
    );
    expect(newPasswordRefusal(new SignInRestartRequiredException())).toBe('time-up');
    expect(newPasswordRefusal(new NotAuthorizedException('Invalid session for the user'))).toBe(
      'time-up',
    );
  });

  it('says the network is the problem when Cognito cannot be reached', () => {
    expect(newPasswordRefusal(new CognitoAuthError('offline', 'NetworkError'))).toBe('network');
  });
});
