// What an iPhone's app switcher shows when a signed-in person leaves the app (issue #554).
import { AppState, Platform, type AppStateStatus } from 'react-native';

import { endSession, startSession } from '@/lib/session';
import { duringSystemPrompt } from '@/lib/system-prompt';

import { isAppCovered, isAppHidden, setAppCovered, setAppHidden } from './app-lock';
import { RELOCK_AFTER_MS, startRelockWatch } from './relock';

const mockFaceIdIsOn = jest.fn(() => Promise.resolve(false));
jest.mock('@/lib/auth', () => ({ biometricUnlockIsOn: () => mockFaceIdIsOn() }));
jest.mock('expo-status-bar', () => ({ setStatusBarStyle: jest.fn() }));

let change: (state: AppStateStatus) => void;

/** Lets the Face ID switch be read, as it is after a long time away. */
async function settle() {
  for (let step = 0; step < 5; step += 1) await Promise.resolve();
}

beforeAll(() => {
  // Before the watch starts, so it measures the time away with this clock.
  jest.useFakeTimers();
  const listen = jest.spyOn(AppState, 'addEventListener');
  startRelockWatch();
  change = listen.mock.calls.at(-1)?.[1] as (state: AppStateStatus) => void;
});

beforeEach(() => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  mockFaceIdIsOn.mockResolvedValue(false);
  setAppHidden(false);
  setAppCovered(false);
  startSession({ role: 'trainer', userId: 'p2' });
});

afterEach(() => jest.restoreAllMocks());
afterAll(() => jest.useRealTimers());

describe('the brand cover for the app switcher', () => {
  it('goes up as the person leaves, before the phone takes its picture', () => {
    change('inactive');
    expect(isAppHidden()).toBe(true);
  });

  it('lifts when the person comes back', async () => {
    for (const state of ['inactive', 'background', 'active'] as const) change(state);
    await settle();
    expect(isAppHidden()).toBe(false);
  });

  it('lifts after a look at Control Centre, which never leaves the app', async () => {
    change('inactive');
    change('active');
    await settle();
    expect(isAppHidden()).toBe(false);
    expect(isAppCovered()).toBe(false);
  });

  it('stays down for a visitor, whose pages are public', () => {
    endSession();
    change('inactive');
    change('background');
    expect(isAppHidden()).toBe(false);
  });

  it('stays down behind the phone’s own prompts, and goes up if the person leaves from one', async () => {
    let close = () => undefined as void;
    const prompt = duringSystemPrompt(() => new Promise<void>((resolve) => (close = resolve)));
    change('inactive');
    expect(isAppHidden()).toBe(false);
    change('background');
    expect(isAppHidden()).toBe(true);
    change('active');
    await settle();
    expect(isAppHidden()).toBe(false);
    close();
    await prompt;
  });

  it('lifts only once the Face ID lock is up after a long time away', async () => {
    let answer = (_: boolean) => undefined as void;
    mockFaceIdIsOn.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    change('inactive');
    change('background');
    jest.advanceTimersByTime(RELOCK_AFTER_MS);
    change('active');
    await settle();
    expect(isAppHidden()).toBe(true);
    answer(true);
    await settle();
    expect(isAppCovered()).toBe(true);
    expect(isAppHidden()).toBe(false);
  });

  it('stays up when the person leaves again while Face ID is still looked up', async () => {
    let answer = (_: boolean) => undefined as void;
    mockFaceIdIsOn.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    change('background');
    jest.advanceTimersByTime(RELOCK_AFTER_MS);
    change('active');
    change('inactive');
    answer(false);
    await settle();
    expect(isAppHidden()).toBe(true);
    change('active');
    await settle();
    expect(isAppHidden()).toBe(false);
  });

  it('lifts even when the Face ID switch cannot be read, so nobody is stuck behind it', async () => {
    mockFaceIdIsOn.mockRejectedValue(new Error('storage busy'));
    change('background');
    jest.advanceTimersByTime(RELOCK_AFTER_MS);
    change('active');
    await settle();
    expect(isAppHidden()).toBe(false);
  });

  it('is drawn on the iPhone only', () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    change('background');
    expect(isAppHidden()).toBe(false);
  });
});
