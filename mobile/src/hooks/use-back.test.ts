import { hasPageBehind } from './use-back';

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
