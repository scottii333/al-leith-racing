import { CognitoAuthError } from 'amazon-cognito-identity-js';

import type { ApiAnswer } from '@/lib/api/client';

const mockProof = { signIn: jest.fn(), fetchAuthSession: jest.fn(), signOut: jest.fn() };
const mockCallApi = jest.fn();

jest.mock('@/lib/api/our-api', () => ({ callApi: (...args: unknown[]) => mockCallApi(...args) }));
jest.mock('@/lib/config', () => ({ apiUrl: 'https://api.test' }));
jest.mock('@/lib/auth/cognito', () => ({
  ...jest.requireActual<object>('./cognito'),
  getProofAuth: () => mockProof,
}));
jest.mock('react-native-get-random-values', () => ({}));
jest.mock('expo-secure-store', () => ({}));

const { deleteAnswerFor, deleteOwnAccount } =
  jest.requireActual<typeof import('./delete-account')>('./delete-account');

const EMAIL = 'karl@example.com';
const named = (name: string, message = name) => new CognitoAuthError(message, name);
const leave = jest.fn(() => Promise.resolve());
let sent: { url: string; init: RequestInit }[];

/** Our server's answer to `DELETE /me`, with the pass it was sent seen in `sent`. */
function serverAnswers(status: number, body: unknown = null) {
  globalThis.fetch = jest.fn((url: string, init: RequestInit) => {
    sent.push({ url, init });
    return Promise.resolve(new Response(status === 204 ? null : JSON.stringify(body), { status }));
  }) as unknown as typeof fetch;
}

beforeEach(() => {
  jest.clearAllMocks();
  sent = [];
  mockCallApi.mockResolvedValue({ ok: true, data: { email: EMAIL } } satisfies ApiAnswer);
  mockProof.signIn.mockResolvedValue({ isSignedIn: true });
  mockProof.signOut.mockResolvedValue(undefined);
  mockProof.fetchAuthSession.mockResolvedValue({ tokens: { accessToken: 'fresh-pass' } });
  serverAnswers(204);
});

describe('deleteOwnAccount', () => {
  it('proves the password with Cognito, then deletes with the fresh pass, and leaves', async () => {
    await expect(deleteOwnAccount('the-password', leave)).resolves.toBe('deleted');
    expect(mockProof.signIn).toHaveBeenCalledWith({ username: EMAIL, password: 'the-password' });
    expect(sent).toHaveLength(1);
    expect(sent[0]!.url).toBe('https://api.test/me');
    expect(sent[0]!.init.method).toBe('DELETE');
    expect(sent[0]!.init.headers).toMatchObject({ Authorization: 'Bearer fresh-pass' });
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it('cancels the extra sign-in after the removal, and a failure there changes nothing', async () => {
    mockProof.signOut.mockImplementation(() => {
      expect(sent).toHaveLength(1);
      return Promise.reject(new Error('offline'));
    });
    await expect(deleteOwnAccount('x', leave)).resolves.toBe('deleted');
    expect(mockProof.signOut).toHaveBeenCalledTimes(1);
  });

  it('never sends the password to our server', async () => {
    await deleteOwnAccount('the-password', leave);
    expect(JSON.stringify(sent)).not.toContain('the-password');
    expect(JSON.stringify(mockCallApi.mock.calls)).not.toContain('the-password');
  });

  it('deletes nothing, and does not leave, when the password is wrong', async () => {
    mockProof.signIn.mockRejectedValue(
      named('NotAuthorizedException', 'Incorrect username or password.'),
    );
    await expect(deleteOwnAccount('nope', leave)).resolves.toBe('wrong-password');
    expect(sent).toEqual([]);
    expect(leave).not.toHaveBeenCalled();
  });

  it.each([
    ['too many tries', named('NotAuthorizedException', 'Password attempts exceeded'), 'too-many'],
    ['no connection', named('NetworkError'), 'network'],
    ['a fault in Cognito', named('InternalErrorException'), 'unavailable'],
  ])('answers %s without deleting', async (_, error, answer) => {
    mockProof.signIn.mockRejectedValue(error);
    await expect(deleteOwnAccount('x', leave)).resolves.toBe(answer);
    expect(sent).toEqual([]);
  });

  it('does not delete when Cognito asks for another step or gives no pass', async () => {
    mockProof.signIn.mockResolvedValue({ isSignedIn: false, nextStep: {} });
    await expect(deleteOwnAccount('x', leave)).resolves.toBe('unavailable');
    mockProof.signIn.mockResolvedValue({ isSignedIn: true });
    mockProof.fetchAuthSession.mockResolvedValue({});
    await expect(deleteOwnAccount('x', leave)).resolves.toBe('unavailable');
    expect(sent).toEqual([]);
  });

  it('stops before asking for the password when our server says who this is fails or has no email', async () => {
    mockCallApi.mockResolvedValue({ ok: false, problem: 'network' });
    await expect(deleteOwnAccount('x', leave)).resolves.toBe('network');
    mockCallApi.mockResolvedValue({ ok: true, data: { email: '' } });
    await expect(deleteOwnAccount('x', leave)).resolves.toBe('unavailable');
    expect(mockProof.signIn).not.toHaveBeenCalled();
  });

  it('does not leave when our server refuses, and says why for the only system admin', async () => {
    serverAnswers(409, { errorCode: 'last_system_admin' });
    await expect(deleteOwnAccount('x', leave)).resolves.toBe('last-admin');
    expect(leave).not.toHaveBeenCalled();
    serverAnswers(401);
    await expect(deleteOwnAccount('x', leave)).resolves.toBe('signed-out');
    serverAnswers(403, { errorCode: 'recent_sign_in_required' });
    await expect(deleteOwnAccount('x', leave)).resolves.toBe('unavailable');
    expect(leave).not.toHaveBeenCalled();
  });
});

describe('a retry after the answer was lost', () => {
  const lostAnswer = () => {
    globalThis.fetch = jest.fn(() =>
      Promise.reject(new Error('offline')),
    ) as unknown as typeof fetch;
  };

  it('counts a 401 as deleted, and leaves, because the old pass is refused once the account is gone', async () => {
    lostAnswer();
    await expect(deleteOwnAccount('x', leave)).resolves.toBe('network');
    expect(leave).not.toHaveBeenCalled();
    mockCallApi.mockResolvedValue({ ok: false, problem: 'signed-out' });
    await expect(deleteOwnAccount('x', leave)).resolves.toBe('deleted');
    expect(leave).toHaveBeenCalledTimes(1);
    expect(mockProof.signIn).toHaveBeenCalledTimes(1);
  });

  it('counts a 401 on the removal itself as deleted too', async () => {
    lostAnswer();
    await deleteOwnAccount('x', leave);
    serverAnswers(401);
    await expect(deleteOwnAccount('x', leave)).resolves.toBe('deleted');
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it('does not read a plain 401 as deleted when no removal was lost', async () => {
    mockCallApi.mockResolvedValue({ ok: false, problem: 'signed-out' });
    await expect(deleteOwnAccount('x', leave)).resolves.toBe('signed-out');
    expect(leave).not.toHaveBeenCalled();
  });

  it('forgets a lost answer after ten minutes', async () => {
    lostAnswer();
    await deleteOwnAccount('x', leave);
    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 11 * 60_000);
    mockCallApi.mockResolvedValue({ ok: false, problem: 'signed-out' });
    await expect(deleteOwnAccount('x', leave)).resolves.toBe('signed-out');
    expect(leave).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });
});

describe('deleteAnswerFor', () => {
  it.each<[ApiAnswer, string]>([
    [{ ok: true, data: null }, 'deleted'],
    [{ ok: false, problem: 'conflict' }, 'unavailable'],
    [{ ok: false, problem: 'conflict', code: 'last_system_admin' }, 'last-admin'],
    [{ ok: false, problem: 'signed-out' }, 'signed-out'],
    [{ ok: false, problem: 'no-pass' }, 'network'],
    [{ ok: false, problem: 'refused' }, 'unavailable'],
    [{ ok: false, problem: 'unavailable' }, 'unavailable'],
  ])('turns %j into %s', (answer, result) => {
    expect(deleteAnswerFor(answer)).toBe(result);
  });
});
