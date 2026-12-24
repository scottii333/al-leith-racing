import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { CognitoAuthError } from 'amazon-cognito-identity-js';

import type { ApiAnswer, ApiProblem } from '@/lib/api/client';

const mockProof = { signIn: jest.fn(), fetchAuthSession: jest.fn(), signOut: jest.fn() };
const mockCallApi = jest.fn();

jest.mock('@/lib/api/our-api', () => ({ callApi: (...args: unknown[]) => mockCallApi(...args) }));
jest.mock('@/lib/config', () => ({ apiUrl: 'https://api.test' }));
jest.mock('@/lib/auth/cognito', () => ({
  ...jest.requireActual<object>('@/lib/auth/cognito'),
  getProofAuth: () => mockProof,
}));
jest.mock('react-native-get-random-values', () => ({}));
jest.mock('expo-secure-store', () => ({}));

const { deleteMember, forgetMember } =
  jest.requireActual<typeof import('./delete-member')>('./delete-member');

const ID = '01900000-0000-7000-8000-00000000000c';
const ADMIN_EMAIL = 'admin@example.com';
let sent: { url: string; init: RequestInit }[];
let account: ApiAnswer;

const no = (problem: ApiProblem): ApiAnswer => ({ ok: false, problem });

/** Our server's answer to the removal, with the pass it was sent seen in `sent`. */
function serverAnswers(status: number, body: unknown = null) {
  globalThis.fetch = jest.fn((url: string, init: RequestInit) => {
    sent.push({ url, init });
    return Promise.resolve(new Response(status === 204 ? null : JSON.stringify(body), { status }));
  }) as unknown as typeof fetch;
}

beforeEach(() => {
  jest.clearAllMocks();
  sent = [];
  account = no('not-found');
  mockCallApi.mockImplementation((path: string) =>
    Promise.resolve(path === '/me' ? { ok: true, data: { email: ADMIN_EMAIL } } : account),
  );
  mockProof.signIn.mockResolvedValue({ isSignedIn: true });
  mockProof.signOut.mockResolvedValue(undefined);
  mockProof.fetchAuthSession.mockResolvedValue({ tokens: { accessToken: 'fresh-pass' } });
  serverAnswers(204);
});

describe('deleteMember', () => {
  it("proves the admin's own password, then deletes that member with the fresh pass", async () => {
    await expect(deleteMember(ID, 'the-password')).resolves.toBe('deleted');
    expect(mockProof.signIn).toHaveBeenCalledWith({
      username: ADMIN_EMAIL,
      password: 'the-password',
    });
    expect(sent).toHaveLength(1);
    expect(sent[0]!.url).toBe(`https://api.test/members/${ID}/account`);
    expect(sent[0]!.init.method).toBe('DELETE');
    expect(sent[0]!.init.headers).toMatchObject({ Authorization: 'Bearer fresh-pass' });
  });

  it('never sends the password to our server', async () => {
    await deleteMember(ID, 'the-password');
    expect(JSON.stringify(sent)).not.toContain('the-password');
    expect(JSON.stringify(mockCallApi.mock.calls)).not.toContain('the-password');
  });

  it('deletes nothing when the password is wrong', async () => {
    mockProof.signIn.mockRejectedValue(
      new CognitoAuthError('Incorrect username or password.', 'NotAuthorizedException'),
    );
    await expect(deleteMember(ID, 'nope')).resolves.toBe('wrong-password');
    expect(sent).toEqual([]);
  });

  it('keeps an odd id inside its own part of the address', async () => {
    await deleteMember('a/../b', 'x');
    expect(sent[0]!.url).toBe('https://api.test/members/a%2F..%2Fb/account');
  });

  it.each([
    [401, 'signed-out'],
    [403, 'unavailable'],
    [429, 'unavailable'],
    [500, 'unavailable'],
    [503, 'unavailable'],
  ])('never says deleted when our server answers %i', async (status, answer) => {
    account = { ok: true, data: { id: ID } };
    serverAnswers(status, { errorCode: 'recent_sign_in_required' });
    await expect(deleteMember(ID, 'x')).resolves.toBe(answer);
  });

  it('takes a refusal as it is, without asking for the account', async () => {
    serverAnswers(403);
    await expect(deleteMember(ID, 'x')).resolves.toBe('unavailable');
    expect(mockCallApi).not.toHaveBeenCalledWith(`/members/${ID}`);
  });
});

describe('when the answer to the removal is lost', () => {
  beforeEach(() => {
    const offline = jest.fn(() => Promise.reject(new Error('offline')));
    globalThis.fetch = offline as unknown as typeof fetch;
  });

  it('says deleted when our server no longer has the account', async () => {
    await expect(deleteMember(ID, 'x')).resolves.toBe('deleted');
  });

  it('says there was no connection when the account is still there', async () => {
    account = { ok: true, data: { id: ID } };
    await expect(deleteMember(ID, 'x')).resolves.toBe('network');
  });

  it('does not guess when it cannot ask', async () => {
    account = no('network');
    await expect(deleteMember(ID, 'x')).resolves.toBe('network');
  });
});

describe('when our server fails after the deletion', () => {
  it('says deleted once our server no longer has the account', async () => {
    serverAnswers(503);
    await expect(deleteMember(ID, 'x')).resolves.toBe('deleted');
  });
});

describe('when our server knows nothing to delete', () => {
  beforeEach(() => serverAnswers(404));

  it('says deleted once our server has no such account, as on a retry after a lost answer', async () => {
    await expect(deleteMember(ID, 'x')).resolves.toBe('deleted');
    expect(mockCallApi).toHaveBeenLastCalledWith(`/members/${ID}`);
  });

  it('never says deleted while the account is still there, as with an older server', async () => {
    account = { ok: true, data: { id: ID } };
    await expect(deleteMember(ID, 'x')).resolves.toBe('unavailable');
  });

  it('does not guess when it cannot ask', async () => {
    account = no('network');
    await expect(deleteMember(ID, 'x')).resolves.toBe('network');
  });
});

describe('forgetMember', () => {
  const OTHER = '01900000-0000-7000-8000-00000000000d';
  const people = [{ id: ID }, { id: OTHER }];
  const client = new QueryClient();
  /** A saved list that a page on screen is showing. */
  const show = (queryKey: string[], data: unknown) => {
    client.setQueryData(queryKey, data);
    const options = { queryKey, queryFn: () => Promise.resolve(data), staleTime: Infinity };
    return new QueryObserver(client, options).subscribe(() => undefined);
  };

  afterEach(() => client.clear());

  it('takes the person out of the lists of people on screen and leaves the others', () => {
    const hide = [show(['members', 'admin'], people), show(['trainer-accounts', 'admin'], people)];
    forgetMember(client, ID);
    expect(client.getQueryData(['members', 'admin'])).toEqual([{ id: OTHER }]);
    expect(client.getQueryData(['trainer-accounts', 'admin'])).toEqual([{ id: OTHER }]);
    hide.forEach((stop) => stop());
  });

  it('drops every saved page that is not on screen, such as their profile or their updates', () => {
    const hide = show(['updates', 'admin'], ['on screen']);
    client.setQueryData(['members', 'admin', ID], { id: ID, email: 'karl@example.com' });
    client.setQueryData(['updates', 'admin', 'one'], ['their update']);
    forgetMember(client, ID);
    expect(client.getQueryData(['members', 'admin', ID])).toBeUndefined();
    expect(client.getQueryData(['updates', 'admin', 'one'])).toBeUndefined();
    expect(client.getQueryData(['updates', 'admin'])).toEqual(['on screen']);
    hide();
  });
});
