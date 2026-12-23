import { setAppCovered, setAppLocked } from './app-lock';
import { closableOptions, guardButtons } from './guard-alerts';

jest.mock('react-native', () => ({ Alert: { alert: jest.fn() } }));

const press = (buttons: ReturnType<typeof guardButtons>) => buttons?.[0]?.onPress?.();

afterEach(() => {
  setAppCovered(false);
  setAppLocked(false);
});

describe('buttons of an alert', () => {
  it('work while the app is open', () => {
    const remove = jest.fn();
    press(guardButtons([{ text: 'Delete', onPress: remove }]));
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['covered', () => setAppCovered(true)],
    ['locked', () => setAppLocked(true)],
  ])('do nothing when it was left open and the app is now %s', (_, lock) => {
    const remove = jest.fn();
    const buttons = guardButtons([{ text: 'Delete', onPress: remove }]);
    lock();
    press(buttons);
    expect(remove).not.toHaveBeenCalled();
  });

  it('still work for an alert the unlock screen opens itself', () => {
    setAppLocked(true);
    const usePassword = jest.fn();
    press(guardButtons([{ text: 'Use password', onPress: usePassword }]));
    expect(usePassword).toHaveBeenCalledTimes(1);
  });
});

describe('Back or a tap outside an alert on Android', () => {
  it('counts as Cancel, and runs what Cancel runs', () => {
    const cancelled = jest.fn();
    const options = closableOptions(
      [{ text: 'Cancel', style: 'cancel', onPress: cancelled }, { text: 'Remove' }],
      undefined,
    );
    expect(options?.cancelable).toBe(true);
    options?.onDismiss?.();
    expect(cancelled).toHaveBeenCalledTimes(1);
  });

  it("does nothing on an alert without Cancel, and keeps an alert's own choice", () => {
    expect(closableOptions([{ text: 'OK' }], undefined)).toBeUndefined();
    const own = { cancelable: false };
    expect(closableOptions([{ text: 'Cancel', style: 'cancel' }], own)).toBe(own);
  });
});
