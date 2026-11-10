import { pageAt } from './page-at';

describe('pageAt', () => {
  it('rounds to the nearest page, so it changes as soon as a swipe passes halfway', () => {
    expect(pageAt(0, 390, 3)).toBe(0);
    expect(pageAt(194, 390, 3)).toBe(0);
    expect(pageAt(196, 390, 3)).toBe(1);
  });

  it('stays inside the list when the list bounces past either end', () => {
    expect(pageAt(-40, 390, 3)).toBe(0);
    expect(pageAt(5000, 390, 3)).toBe(2);
  });

  it('is safe before the width is known', () => {
    expect(pageAt(100, 0, 3)).toBe(0);
    expect(pageAt(100, 390, 0)).toBe(0);
  });
});
