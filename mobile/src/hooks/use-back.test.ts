import { BACK_LOCK_MS, backOnce, hasPageBehind } from './use-back';
import { claimAppOpen } from './use-open-screen';

afterEach(() => jest.restoreAllMocks());

const stack = (...names: string[]) => ({
  index: names.length - 1,
  routes: names.map((name) => ({ name })),
});

describe('hasPageBehind', () => {
  it('is true when a page of the same stack is under this one', () => {
    expect(hasPageBehind(stack('horses', 'horse/[key]'))).toBe(true);
    expect(hasPageBehind(stack('index', '(tabs)', 'win/[key]'))).toBe(true);
    expect(hasPageBehind(stack('index', 'members', 'win/[key]'))).toBe(true);
  });

  it('is false for the only page of its stack, even when another tab could go back', () => {
    expect(hasPageBehind(stack('horse/[key]'))).toBe(false);
  });

  it('is false when only Welcome is under it (the app opened straight onto the page)', () => {
    expect(hasPageBehind(stack('index', 'win/[key]'))).toBe(false);
    expect(hasPageBehind(stack('index', 'trainer/[key]'))).toBe(false);
  });

  it('is false when the state is not known', () => {
    expect(hasPageBehind(undefined)).toBe(false);
  });
});

describe('backOnce', () => {
  it('goes back once for a double tap, also when the second tap lands on the page under it', () => {
    const now = jest.spyOn(performance, 'now').mockReturnValue(10_000);
    const top = jest.fn();
    const under = jest.fn();
    backOnce(top)();
    now.mockReturnValue(10_000 + 200);
    backOnce(top)();
    backOnce(under)();
    expect(top).toHaveBeenCalledTimes(1);
    expect(under).not.toHaveBeenCalled();
  });

  it('goes back again for a second, separate tap a moment later', () => {
    const now = jest.spyOn(performance, 'now').mockReturnValue(20_000);
    const back = jest.fn();
    backOnce(back)();
    now.mockReturnValue(20_000 + BACK_LOCK_MS);
    backOnce(back)();
    expect(back).toHaveBeenCalledTimes(2);
  });

  it('is not held by a page that just opened, so Back works right away', () => {
    jest.spyOn(performance, 'now').mockReturnValue(30_000);
    const back = jest.fn();
    expect(claimAppOpen()).toBe(true);
    backOnce(back)();
    expect(back).toHaveBeenCalledTimes(1);
  });
});
