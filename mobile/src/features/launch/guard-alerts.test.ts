import { setAppCovered, setAppLocked } from './app-lock';
import { guardButtons } from './guard-alerts';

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
