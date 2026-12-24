import { getSession } from '@/lib/session';

const mockCognito = {
  signInWithCognito: jest.fn(() => Promise.resolve('signed-in')),
  setNewPasswordWithCognito: jest.fn(),
  keptSignIn: jest.fn(),
  signOutOfCognito: jest.fn(() => Promise.resolve()),
  passForApi: jest.fn(() => Promise.resolve<string | undefined>('the-pass')),
};
const mockFetch = jest.fn<Promise<Response>, [string, RequestInit?]>();

jest.mock('@/lib/auth/cognito', () => mockCognito);
jest.mock('@/lib/auth/new-install', () => ({ withoutEarlierInstall: (kept: unknown) => kept }));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(() => Promise.resolve(null)),
  deleteItemAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/config', () => ({ apiUrl: 'https://api.example.com' }));

// The real client and sign-in code, with only the network faked: set before they load.
globalThis.fetch = mockFetch as unknown as typeof fetch;
const { callApi } = jest.requireActual<typeof import('@/lib/api/our-api')>('@/lib/api/our-api');
const { agreeToCommunityRules, signIn, signOut } =
  jest.requireActual<typeof import('./index')>('./index');

const owner = { id: 'p3', fullName: 'Khadija', role: 'owner', status: 'active' };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const refusal = {
  statusCode: 403,
  error: 'Forbidden',
  message: 'Agree to the community rules first',
  errorCode: 'community_rules_not_agreed',
};
const comment = { post: { body: 'Well run' } };
const later = () => new Promise((resolve) => setTimeout(resolve, 5));

/** What our server answers: GET /me says `account`, and a post is refused with `postAnswer`. */
let account: Record<string, unknown>;
let postAnswer: () => Response;
let meSlow = false;

beforeEach(async () => {
  await signOut();
  jest.clearAllMocks();
  mockCognito.passForApi.mockResolvedValue('the-pass');
  account = { ...owner, rulesToAccept: false };
  postAnswer = () => json(403, refusal);
  meSlow = false;
  mockFetch.mockImplementation(async (url) => {
    if (!url.endsWith('/me')) return postAnswer();
    // Slow, so calls refused together are all in before the answer comes.
    if (meSlow) await later();
    return json(200, account);
  });
  await signIn('owner@example.com', 'secret');
});

const asked = () => mockFetch.mock.calls.filter(([url]) => url.endsWith('/me')).length;

describe('a post refused until the community rules are agreed (issue #318, decision 0076)', () => {
  it('asks GET /me again, so the session shows the rules, and the call still says refused', async () => {
    expect(asked()).toBe(1);
    account = { ...account, rulesToAccept: true };
    await expect(callApi('/updates/u1/comments', comment)).resolves.toEqual({
      ok: false,
      problem: 'refused',
    });
    expect(asked()).toBe(2);
    expect(getSession()?.rulesToAccept).toBe(true);
  });

  it('asks GET /me once when two calls are refused at the same time', async () => {
    account = { ...account, rulesToAccept: true };
    meSlow = true;
    await Promise.all([callApi('/updates/u1/comments', comment), callApi('/horses', { post: {} })]);
    expect(asked()).toBe(2);
    expect(getSession()?.rulesToAccept).toBe(true);
  });

  it('asks once, and does not loop, when GET /me says no rules are to be agreed', async () => {
    await expect(callApi('/updates/u1/comments', comment)).resolves.toEqual({
      ok: false,
      problem: 'refused',
    });
    await later();
    expect(asked()).toBe(2);
    expect(getSession()?.rulesToAccept).toBe(false);
  });

  it('asks again for a later refusal, so rules that came back are not missed', async () => {
    await callApi('/updates/u1/comments', comment);
    account = { ...account, rulesToAccept: true };
    await callApi('/updates/u1/comments', comment);
    expect(asked()).toBe(3);
    expect(getSession()?.rulesToAccept).toBe(true);
  });

  it('does not ask GET /me for any other 403', async () => {
    postAnswer = () => json(403, { statusCode: 403, error: 'Forbidden', message: 'No' });
    await expect(callApi('/horses', { post: {} })).resolves.toEqual({
      ok: false,
      problem: 'refused',
    });
    postAnswer = () => json(403, { errorCode: 'something_else' });
    await expect(callApi('/horses', { post: {} })).resolves.toEqual({
      ok: false,
      problem: 'refused',
    });
    expect(asked()).toBe(1);
  });

  it('leaves the session alone when the person signed out while the call was on its way', async () => {
    let answer: () => void = () => undefined;
    postAnswer = () => json(403, refusal);
    mockFetch.mockImplementationOnce(
      () => new Promise((resolve) => (answer = () => resolve(postAnswer()))),
    );
    const posting = callApi('/updates/u1/comments', comment);
    await later();
    await signOut();
    mockCognito.passForApi.mockResolvedValue(undefined);
    answer();
    await expect(posting).resolves.toEqual({ ok: false, problem: 'refused' });
    expect(asked()).toBe(1);
    expect(getSession()).toBeUndefined();
  });

  it('signs the person out when asking again finds the account removed', async () => {
    account = { ...account, status: 'removed' };
    await callApi('/updates/u1/comments', comment);
    expect(getSession()).toBeUndefined();
    expect(mockCognito.signOutOfCognito).toHaveBeenCalled();
  });

  it('lets the member post after agreeing to the rules shown', async () => {
    account = { ...account, rulesToAccept: true };
    await callApi('/updates/u1/comments', comment);
    expect(getSession()?.rulesToAccept).toBe(true);
    account = { ...account, rulesToAccept: false };
    mockFetch.mockImplementation((url) =>
      Promise.resolve(url.endsWith('/me/community-rules') ? json(200, account) : json(201, {})),
    );
    await expect(agreeToCommunityRules(1)).resolves.toBeUndefined();
    expect(getSession()?.rulesToAccept).toBe(false);
    await expect(callApi('/updates/u1/comments', comment)).resolves.toEqual({ ok: true, data: {} });
  });
});
