import { AppState, type AppStateStatus } from 'react-native';

import { getSession } from '@/lib/session';

type AuthEvent = 'SIGNED_OUT' | 'TOKEN_REFRESHED';

const mockAuth = {
  signInWithPassword: jest.fn(),
  getClaims: jest.fn(),
  getSession: jest.fn(),
  signOut: jest.fn(() => Promise.resolve({ error: null })),
  startAutoRefresh: jest.fn(),
  stopAutoRefresh: jest.fn(),
  onAuthStateChange: jest.fn(),
};

jest.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: mockAuth }) }));
jest.mock('expo-secure-store', () => ({ deleteItemAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('@/lib/config', () => ({
  supabaseConfig: { url: 'https://example.supabase.co', publishableKey: 'key' },
}));

// Loaded after the mocks above, so the sign-in code talks to the fake Supabase.
const { restoreSignIn, signIn, signOut } = jest.requireActual<typeof import('./index')>('./index');

const trainerPass = {
  data: { claims: { app_role: 'trainer', trainer_key: 'burke' } },
  error: null,
};
const noRolePass = { data: { claims: { app_role: 'user' } }, error: null };

/** Lets the promises started by an event run to the end. */
async function settle() {
  for (let step = 0; step < 10; step += 1) await Promise.resolve();
}

beforeEach(async () => {
  jest.clearAllMocks();
  await signOut();
});

describe('signIn', () => {
  it('signs a trainer in with their place on the team', async () => {
    mockAuth.signInWithPassword.mockResolvedValue({ error: null });
    mockAuth.getClaims.mockResolvedValue(trainerPass);
    await expect(signIn('trainer11@example.com', 'secret')).resolves.toBeUndefined();
    expect(getSession()).toEqual({ role: 'trainer', trainerKey: 'burke' });
  });

  it('gives one message for a wrong email or password, so emails cannot be tested', async () => {
    mockAuth.signInWithPassword.mockResolvedValue({ error: { status: 400 } });
    await expect(signIn('who@example.com', 'wrong')).resolves.toBe('wrong-details');
    expect(getSession()).toBeUndefined();
  });

  it('says when there were too many tries, so the person waits instead of retrying', async () => {
    mockAuth.signInWithPassword.mockResolvedValue({ error: { status: 429 } });
    await expect(signIn('a@example.com', 'x')).resolves.toBe('too-many');
    expect(getSession()).toBeUndefined();
  });

  it('says the network failed for any other problem', async () => {
    mockAuth.signInWithPassword.mockResolvedValue({ error: { status: 500 } });
    await expect(signIn('a@example.com', 'x')).resolves.toBe('network');
    mockAuth.signInWithPassword.mockRejectedValue(new Error('offline'));
    await expect(signIn('a@example.com', 'x')).resolves.toBe('network');
  });

  it('refuses an account with no role and throws its pass away (R2)', async () => {
    mockAuth.signInWithPassword.mockResolvedValue({ error: null });
    mockAuth.getClaims.mockResolvedValue(noRolePass);
    await expect(signIn('new@example.com', 'secret')).resolves.toBe('no-access');
    expect(getSession()).toBeUndefined();
    expect(mockAuth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('signOut', () => {
  it('ends the session and forgets the pass on this phone', async () => {
    mockAuth.signInWithPassword.mockResolvedValue({ error: null });
    mockAuth.getClaims.mockResolvedValue(trainerPass);
    await signIn('trainer11@example.com', 'secret');
    await signOut();
    expect(getSession()).toBeUndefined();
    expect(mockAuth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('restoreSignIn', () => {
  function listener(): (event: AuthEvent) => void {
    return mockAuth.onAuthStateChange.mock.calls.at(-1)?.[0];
  }

  it('signs the person back in from a good pass kept on the phone', async () => {
    mockAuth.getSession.mockResolvedValue({ data: { session: {} } });
    mockAuth.getClaims.mockResolvedValue(trainerPass);
    await restoreSignIn();
    expect(getSession()).toEqual({ role: 'trainer', trainerKey: 'burke' });
  });

  it('stays signed out when there is no pass, or it cannot be read', async () => {
    mockAuth.getSession.mockResolvedValue({ data: { session: null } });
    await restoreSignIn();
    expect(getSession()).toBeUndefined();
    mockAuth.getSession.mockRejectedValue(new Error('damaged'));
    await restoreSignIn();
    expect(getSession()).toBeUndefined();
  });

  it('signs out when a refreshed pass no longer has a role', async () => {
    jest.useFakeTimers();
    mockAuth.getSession.mockResolvedValue({ data: { session: {} } });
    mockAuth.getClaims.mockResolvedValue(trainerPass);
    await restoreSignIn();
    mockAuth.getClaims.mockResolvedValue(noRolePass);
    listener()('TOKEN_REFRESHED');
    await jest.runAllTimersAsync();
    expect(getSession()).toBeUndefined();
    jest.useRealTimers();
  });

  it('signs the person in once the pass refreshes, after the app opened offline', async () => {
    jest.useFakeTimers();
    mockAuth.getSession.mockResolvedValue({ data: { session: {} } });
    mockAuth.getClaims.mockResolvedValue({ data: null, error: { message: 'offline' } });
    await restoreSignIn();
    expect(getSession()).toBeUndefined();
    mockAuth.getClaims.mockResolvedValue(trainerPass);
    listener()('TOKEN_REFRESHED');
    await jest.runAllTimersAsync();
    expect(getSession()).toEqual({ role: 'trainer', trainerKey: 'burke' });
    jest.useRealTimers();
  });

  it('tries the kept pass again when the person comes back to an app opened offline', async () => {
    const watch = jest.spyOn(AppState, 'addEventListener');
    mockAuth.getSession.mockResolvedValue({ data: { session: {} } });
    mockAuth.getClaims.mockResolvedValue({ data: null, error: { message: 'offline' } });
    await restoreSignIn();
    expect(getSession()).toBeUndefined();
    mockAuth.getClaims.mockResolvedValue(trainerPass);
    const onChange = watch.mock.calls.at(-1)?.[1] as (state: AppStateStatus) => void;
    onChange('active');
    await settle();
    expect(getSession()).toEqual({ role: 'trainer', trainerKey: 'burke' });
  });

  it('stays signed out on coming back when no pass is kept', async () => {
    const watch = jest.spyOn(AppState, 'addEventListener');
    mockAuth.getSession.mockResolvedValue({ data: { session: null } });
    await restoreSignIn();
    const onChange = watch.mock.calls.at(-1)?.[1] as (state: AppStateStatus) => void;
    onChange('active');
    await settle();
    expect(mockAuth.getClaims).not.toHaveBeenCalled();
    expect(getSession()).toBeUndefined();
  });

  it('ends the session when Supabase says the person signed out', async () => {
    mockAuth.getSession.mockResolvedValue({ data: { session: {} } });
    mockAuth.getClaims.mockResolvedValue(trainerPass);
    await restoreSignIn();
    listener()('SIGNED_OUT');
    expect(getSession()).toBeUndefined();
  });
});
