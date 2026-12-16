import {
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
  const navigator = { push: jest.fn(), back: jest.fn() };
  const open = createOpener(claim, navigator);
  return { open, navigator, wait: (ms: number) => (now += ms) };
}

describe('mayOpen', () => {
  it('lets a screen open only once the lock has run out', () => {
    expect(mayOpen(100, 0)).toBe(true);
    expect(mayOpen(100, 101)).toBe(false);
    expect(mayOpen(101, 101)).toBe(true);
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

describe('guardLinkPress', () => {
  it('lets the first tap on a link through and stops a second one inside the lock', () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(5_000);
    const first = { preventDefault: jest.fn() };
    const second = { preventDefault: jest.fn() };
    guardLinkPress(first);
    now.mockReturnValue(5_000 + OPEN_LOCK_MS - 1);
    guardLinkPress(second);
    expect(first.preventDefault).not.toHaveBeenCalled();
    expect(second.preventDefault).toHaveBeenCalledTimes(1);
    now.mockRestore();
  });
});
