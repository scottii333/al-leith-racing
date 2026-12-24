import {
  appOpener,
  claimAppOpen,
  createOpener,
  createOpenLock,
  guardLinkPress,
  mayOpen,
  OPEN_LOCK_MS,
} from './use-open-screen';

/** A lock on a clock the test moves by hand, and an opener that records what it opened. */
function setup() {
  let now = 1_000;
  const claim = createOpenLock(() => now);
  const navigator = { push: jest.fn(), navigate: jest.fn(), back: jest.fn() };
  const open = createOpener(claim, navigator);
  return { open, navigator, wait: (ms: number) => (now += ms) };
}

afterEach(() => jest.restoreAllMocks());

describe('mayOpen', () => {
  it('lets a screen open only once the lock has run out', () => {
    expect(mayOpen(100, 0)).toBe(true);
    expect(mayOpen(100, 101)).toBe(false);
    expect(mayOpen(101, 101)).toBe(true);
  });

  it('never stays locked when the clock goes back', () => {
    expect(mayOpen(1_000 - OPEN_LOCK_MS - 1, 1_000)).toBe(true);
  });
});

describe('createOpener', () => {
  it('opens the first tap', () => {
    const { open, navigator } = setup();
    open('/members/post/a');
    expect(navigator.push).toHaveBeenCalledWith('/members/post/a');
  });

  it('ignores a second tap on the same update within the lock (the double-tap bug)', () => {
    const { open, navigator, wait } = setup();
    open('/members/post/a');
    wait(OPEN_LOCK_MS - 1);
    open('/members/post/a');
    expect(navigator.push).toHaveBeenCalledTimes(1);
  });

  it('opens again once the lock has run out', () => {
    const { open, navigator, wait } = setup();
    open('/members/post/a');
    wait(OPEN_LOCK_MS);
    open('/members/post/a');
    expect(navigator.push).toHaveBeenCalledTimes(2);
  });

  it('also ignores a different screen inside the lock, so two pages never stack up', () => {
    const { open, navigator, wait } = setup();
    open('/members/post/a');
    wait(100);
    open('/members/member/trainer-1');
    expect(navigator.push).toHaveBeenCalledTimes(1);
    expect(navigator.push).toHaveBeenCalledWith('/members/post/a');
  });

  it('opens again at once after the clock jumps back, instead of waiting for it to catch up', () => {
    const { open, navigator, wait } = setup();
    open('/members/post/a');
    wait(-60 * 60 * 1_000);
    open('/members/post/a');
    expect(navigator.push).toHaveBeenCalledTimes(2);
  });

  it('frees the lock after the wait even when opening failed', () => {
    const { open, navigator, wait } = setup();
    navigator.push.mockImplementationOnce(() => {
      throw new Error('no screen');
    });
    expect(() => open('/members/post/a')).toThrow('no screen');
    wait(OPEN_LOCK_MS);
    open('/members/post/a');
    expect(navigator.push).toHaveBeenCalledTimes(2);
  });

  it('goes to a page already in the app with navigate, and the lock still stops a second tap', () => {
    const { open, navigator } = setup();
    open('/team', { navigate: true });
    open('/team', { navigate: true });
    expect(navigator.navigate).toHaveBeenCalledTimes(1);
    expect(navigator.navigate).toHaveBeenCalledWith('/team');
    expect(navigator.push).not.toHaveBeenCalled();
  });

  it('closes the sheet first and then goes to a page already in the app', () => {
    const { open, navigator } = setup();
    open('/team', { closeSheet: true, navigate: true });
    const [backAt] = navigator.back.mock.invocationCallOrder;
    const [navigateAt] = navigator.navigate.mock.invocationCallOrder;
    expect(backAt).toBeLessThan(navigateAt ?? 0);
    expect(navigator.push).not.toHaveBeenCalled();
  });

  it('closes the sheet first when asked, and does nothing at all for an ignored tap', () => {
    const { open, navigator } = setup();
    open('/members/member/trainer-1', { closeSheet: true });
    open('/members/member/trainer-1', { closeSheet: true });
    expect(navigator.back).toHaveBeenCalledTimes(1);
    expect(navigator.push).toHaveBeenCalledTimes(1);
    const [backAt] = navigator.back.mock.invocationCallOrder;
    const [pushAt] = navigator.push.mock.invocationCallOrder;
    expect(backAt).toBeLessThan(pushAt ?? 0);
  });
});

describe('the app-wide lock', () => {
  it('lets the first tap on a link through and stops a second one inside the lock', () => {
    const now = jest.spyOn(performance, 'now').mockReturnValue(5_000);
    const first = { preventDefault: jest.fn() };
    const second = { preventDefault: jest.fn() };
    guardLinkPress(first);
    now.mockReturnValue(5_000 + OPEN_LOCK_MS - 1);
    guardLinkPress(second);
    expect(first.preventDefault).not.toHaveBeenCalled();
    expect(second.preventDefault).toHaveBeenCalledTimes(1);
  });

  it('is shared: a tap on a link and a tap on the update never both open a page', () => {
    const now = jest.spyOn(performance, 'now').mockReturnValue(50_000);
    const navigator = { push: jest.fn(), navigate: jest.fn(), back: jest.fn() };
    guardLinkPress({ preventDefault: jest.fn() });
    now.mockReturnValue(50_000 + 100);
    appOpener(navigator)('/members/post/a');
    expect(navigator.push).not.toHaveBeenCalled();
  });

  it('is shared by a switch of tab: the second tap opens no page in the tab it lands on', () => {
    const now = jest.spyOn(performance, 'now').mockReturnValue(90_000);
    const second = { preventDefault: jest.fn() };
    expect(claimAppOpen()).toBe(true);
    now.mockReturnValue(90_000 + 200);
    guardLinkPress(second);
    expect(second.preventDefault).toHaveBeenCalledTimes(1);
    expect(claimAppOpen()).toBe(false);
    now.mockReturnValue(90_000 + OPEN_LOCK_MS);
    expect(claimAppOpen()).toBe(true);
  });
});
