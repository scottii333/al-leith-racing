import type { ApiAnswer, ApiProblem, ApiRequest } from '@/lib/api/client';
import { getSession } from '@/lib/session';

const mockCall = jest.fn<Promise<ApiAnswer>, [string, ApiRequest?]>();
const mockCognito = {
  signInWithCognito: jest.fn(() => Promise.resolve('signed-in')),
  setNewPasswordWithCognito: jest.fn(),
  keptSignIn: jest.fn(),
  signOutOfCognito: jest.fn(() => Promise.resolve()),
  passForApi: jest.fn(),
};

jest.mock('@/lib/api/client', () => ({ createApiClient: () => mockCall }));
jest.mock('@/lib/auth/cognito', () => mockCognito);
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(() => Promise.resolve(null)),
  deleteItemAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/config', () => ({ apiUrl: 'https://api.example.com' }));

// Loaded after the mocks above, so the code talks to the fake Cognito and API.
const { agreeToCommunityRules, signIn, signOut } =
  jest.requireActual<typeof import('./index')>('./index');

const owner = { id: 'p3', fullName: 'Khadija', role: 'owner', status: 'active' };
const asked = { ...owner, rulesToAccept: true };
const agreed = { ...owner, rulesToAccept: false };
const found = (data: unknown): ApiAnswer => ({ ok: true, data });
const problem = (kind: ApiProblem): ApiAnswer => ({ ok: false, problem: kind });

/** Signs in an owner who still has the rules to accept, as after Set your password. */
async function signInAsked() {
  mockCall.mockResolvedValueOnce(found(asked));
  await signIn('owner@example.com', 'secret');
  mockCall.mockClear();
}

const rulesAsked = () => getSession()?.rulesToAccept;

beforeEach(async () => {
  await signOut();
  jest.clearAllMocks();
  await signInAsked();
});

describe('agreeToCommunityRules (rule R23, decision 0076)', () => {
  it('sends the version shown, then opens the members area with the account our server sent back', async () => {
    mockCall.mockResolvedValueOnce(found(agreed));
    await expect(agreeToCommunityRules(1)).resolves.toBeUndefined();
    expect(mockCall).toHaveBeenCalledWith('/me/community-rules', { post: { version: 1 } });
    expect(mockCall).toHaveBeenCalledTimes(1);
    expect(rulesAsked()).toBe(false);
  });

  it.each([
    ['signed out (401)', 'signed-out', 'signed-out'],
    ['a broken body (400)', 'refused', 'refused'],
    ['no internet', 'network', 'network'],
    ['a pass that could not be renewed offline', 'no-pass', 'network'],
    ['our server busy or down', 'unavailable', 'unavailable'],
  ] as const)('keeps the rules on screen after %s', async (_, kind, expected) => {
    mockCall.mockResolvedValueOnce(problem(kind));
    await expect(agreeToCommunityRules(1)).resolves.toBe(expected);
    expect(rulesAsked()).toBe(true);
  });

  it('asks our server again after 409, and opens the area when the rules were agreed on another phone', async () => {
    mockCall.mockResolvedValueOnce(problem('conflict')).mockResolvedValueOnce(found(agreed));
    await expect(agreeToCommunityRules(1)).resolves.toBeUndefined();
    expect(mockCall).toHaveBeenLastCalledWith('/me');
    expect(rulesAsked()).toBe(false);
  });

  it('says it was not accepted when our server still asks for newer rules after 409', async () => {
    mockCall.mockResolvedValueOnce(problem('conflict')).mockResolvedValueOnce(found(asked));
    await expect(agreeToCommunityRules(1)).resolves.toBe('refused');
    expect(rulesAsked()).toBe(true);
  });

  it('passes on a lost connection while asking again after 409', async () => {
    mockCall.mockResolvedValueOnce(problem('conflict')).mockResolvedValueOnce(problem('network'));
    await expect(agreeToCommunityRules(1)).resolves.toBe('network');
    expect(rulesAsked()).toBe(true);
  });

  it('signs out an account removed in the meantime', async () => {
    mockCall
      .mockResolvedValueOnce(problem('conflict'))
      .mockResolvedValueOnce(found({ ...owner, status: 'removed' }));
    await expect(agreeToCommunityRules(1)).resolves.toBeUndefined();
    expect(getSession()).toBeUndefined();
    expect(mockCognito.signOutOfCognito).toHaveBeenCalled();
  });

  it('never takes an answer about someone else: it asks who this is instead', async () => {
    mockCall
      .mockResolvedValueOnce(found({ ...agreed, id: 'someone-else' }))
      .mockResolvedValueOnce(found(agreed));
    await expect(agreeToCommunityRules(1)).resolves.toBeUndefined();
    expect(mockCall).toHaveBeenLastCalledWith('/me');
    expect(getSession()?.userId).toBe('p3');
  });

  it('drops the answer when the person signed out while it was on its way', async () => {
    let answer: (value: ApiAnswer) => void = () => undefined;
    mockCall.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    const agreeing = agreeToCommunityRules(1);
    await signOut();
    answer(found(agreed));
    await expect(agreeing).resolves.toBeUndefined();
    expect(getSession()).toBeUndefined();
  });
});
