// What Android's recent-apps screen shows of a signed-in person's app (issue #554).
import type * as ReactNative from 'react-native';

import type * as SessionStore from '@/lib/session';

import type * as Cover from './recents-cover';

const mockSetHidden = jest.fn((_: boolean) => Promise.resolve());
const mockModule = { RecentsCover: { setHidden: mockSetHidden } as object | null };
jest.mock('../../../modules/recents-cover', () => mockModule);

const trainer = { role: 'trainer', userId: 'p2' } as const;
const owner = { role: 'owner', userId: 'p7' } as const;

/** A fresh start of the app: nobody signed in and nothing watched yet. */
function startApp(os: 'android' | 'ios' = 'android') {
  jest.resetModules();
  jest.replaceProperty(jest.requireActual<typeof ReactNative>('react-native').Platform, 'OS', os);
  const session = jest.requireActual<typeof SessionStore>('@/lib/session');
  const { hideFromRecentsWhileSignedIn } = jest.requireActual<typeof Cover>('./recents-cover');
  return { ...session, hideFromRecentsWhileSignedIn };
}

const told = () => mockSetHidden.mock.calls.map(([hidden]) => hidden);

beforeEach(() => {
  mockSetHidden.mockReset().mockResolvedValue(undefined);
  mockModule.RecentsCover = { setHidden: mockSetHidden };
});

afterEach(() => jest.restoreAllMocks());

describe('the recent-apps screen on Android', () => {
  it('shows the pages of a visitor', () => {
    startApp().hideFromRecentsWhileSignedIn();
    expect(told()).toEqual([false]);
  });

  it('hides the pages from sign-in until sign-out', () => {
    const app = startApp();
    app.hideFromRecentsWhileSignedIn();
    app.startSession(trainer);
    expect(told()).toEqual([false, true]);
    app.endSession();
    expect(told()).toEqual([false, true, false]);
  });

  it('hides them at once when someone is already signed in', () => {
    const app = startApp();
    app.startSession(owner);
    app.hideFromRecentsWhileSignedIn();
    expect(told()).toEqual([true]);
  });

  it('stays hidden through a refreshed pass, a new photo and a change of account', () => {
    const app = startApp();
    app.hideFromRecentsWhileSignedIn();
    app.startSession(trainer);
    app.startSession(trainer);
    app.updateSession({ photoUrl: 'https://example.com/a.jpg' });
    app.startSession(owner);
    expect(told()).toEqual([false, true]);
  });

  it('is watched once, however often it is started', () => {
    const app = startApp();
    app.hideFromRecentsWhileSignedIn();
    app.hideFromRecentsWhileSignedIn();
    app.startSession(trainer);
    expect(told()).toEqual([false, true]);
  });

  it('never stops the app when the phone refuses, and tries again at the next change', async () => {
    const app = startApp();
    app.hideFromRecentsWhileSignedIn();
    mockSetHidden.mockRejectedValueOnce(new Error('no window'));
    app.startSession(trainer);
    await Promise.resolve();
    await Promise.resolve();
    app.startSession(trainer);
    expect(told()).toEqual([false, true, true]);
  });
});

describe('where there is nothing to do', () => {
  it('leaves an iPhone alone, which has its own cover', () => {
    const app = startApp('ios');
    app.hideFromRecentsWhileSignedIn();
    app.startSession(trainer);
    expect(told()).toEqual([]);
  });

  it('opens an app that was built before this part was added', () => {
    mockModule.RecentsCover = null;
    const app = startApp();
    app.hideFromRecentsWhileSignedIn();
    expect(() => app.startSession(trainer)).not.toThrow();
    expect(told()).toEqual([]);
  });
});
