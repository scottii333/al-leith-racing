// Only this phone stays signed in after a new password (issue #555), with the real sign-in library
// and a fake Cognito behind it, so a new version of the library cannot quietly change what is sent.
const mockPass = jest.fn<Promise<string | undefined>, []>();
const mockSignIn = jest.fn();
const mockKept = jest.fn();

jest.mock('@/lib/auth/cognito', () => ({
  passForApi: () => mockPass(),
  signInWithCognito: (...args: unknown[]) => mockSignIn(...args),
  keptSignIn: (...args: unknown[]) => mockKept(...args),
}));
jest.mock('@/lib/config', () => ({
  cognitoConfig: { userPoolId: 'eu-north-1_Example', clientId: 'example' },
}));

const { signInOnlyHere } =
  jest.requireActual<typeof import('./only-this-phone')>('./only-this-phone');

const encode = (value: object) => btoa(JSON.stringify(value));
const PASS = `${encode({ alg: 'RS256' })}.${encode({ sub: 'p1', origin_jti: 'j1' })}.signature`;

const mockFetch = jest.fn();
globalThis.fetch = mockFetch as unknown as typeof fetch;

/** Cognito answers every request with this status. */
function cognitoAnswers(status: number, body: object = {}) {
  const answer = { ok: status < 300, status, headers: { get: () => null }, json: async () => body };
  mockFetch.mockResolvedValue(answer);
}

/** Runs the call to its end, skipping its waits. */
async function run() {
  const answer = signInOnlyHere('a@example.com', 'new-pass-word');
  await jest.advanceTimersByTimeAsync(60_000);
  return answer;
}

beforeEach(() => {
  jest.useFakeTimers();
  mockFetch.mockReset();
  mockPass.mockReset().mockResolvedValue(PASS);
  mockSignIn.mockReset().mockResolvedValue('signed-in');
  mockKept.mockReset().mockResolvedValue({ kind: 'signed-in', userId: 'p1' });
});

afterEach(() => jest.useRealTimers());

describe('signInOnlyHere', () => {
  it('cancels every pass with the one of this phone, then signs in again with the new password', async () => {
    cognitoAnswers(200);
    await expect(run()).resolves.toBe('signed-in');
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, request] = mockFetch.mock.calls[0];
    expect(url).toBe('https://cognito-idp.eu-north-1.amazonaws.com');
    expect(request.headers['X-Amz-Target']).toBe('AWSCognitoIdentityProviderService.GlobalSignOut');
    expect(JSON.parse(request.body)).toEqual({ AccessToken: PASS });
    expect(mockSignIn).toHaveBeenCalledTimes(1);
    expect(mockSignIn).toHaveBeenCalledWith('a@example.com', 'new-pass-word');
    // Really renewed at Cognito, not only read from the phone.
    expect(mockKept).toHaveBeenCalledWith(true);
  });

  it('signs in only in a later second, because Cognito cancels the passes of the same one too', async () => {
    cognitoAnswers(200);
    const answer = signInOnlyHere('a@example.com', 'new-pass-word');
    await jest.advanceTimersByTimeAsync(1000);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockSignIn).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(100);
    await expect(answer).resolves.toBe('signed-in');
  });

  it('leaves this phone as it is, and says so, when Cognito refuses', async () => {
    cognitoAnswers(400, { __type: 'NotAuthorizedException', message: 'no' });
    await expect(run()).resolves.toBe('others-stay');
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('leaves this phone as it is, and says so, when Cognito cannot be reached', async () => {
    mockFetch.mockRejectedValue(new TypeError('Network request failed'));
    await expect(run()).resolves.toBe('others-stay');
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('asks nothing of Cognito without a pass', async () => {
    cognitoAnswers(200);
    mockPass.mockResolvedValue(undefined);
    await expect(run()).resolves.toBe('others-stay');
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('says this phone is signed out when the new sign-in does not work', async () => {
    cognitoAnswers(200);
    mockSignIn.mockResolvedValue('network');
    await expect(run()).resolves.toBe('signed-out');
  });

  it('signs in again when the cancel went through but its answer got lost', async () => {
    cognitoAnswers(400, {
      __type: 'NotAuthorizedException',
      message: 'Access Token has been revoked',
    });
    mockKept.mockResolvedValueOnce({ kind: 'signed-out' });
    await expect(run()).resolves.toBe('signed-in');
    expect(mockSignIn).toHaveBeenCalledWith('a@example.com', 'new-pass-word');
  });

  it('keeps the pass when the phone is offline, as nobody can say whether it was cancelled', async () => {
    mockFetch.mockRejectedValue(new TypeError('Network request failed'));
    mockKept.mockResolvedValue({ kind: 'offline' });
    await expect(run()).resolves.toBe('others-stay');
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('signs in once more when the new pass was cancelled along with the old ones', async () => {
    cognitoAnswers(200);
    mockKept.mockResolvedValueOnce({ kind: 'signed-out' });
    await expect(run()).resolves.toBe('signed-in');
    expect(mockSignIn).toHaveBeenCalledTimes(2);
  });

  it('never says this phone is signed in with a pass that does not work', async () => {
    cognitoAnswers(200);
    mockKept.mockResolvedValue({ kind: 'signed-out' });
    await expect(run()).resolves.toBe('signed-out');
    expect(mockSignIn).toHaveBeenCalledTimes(2);
  });
});
