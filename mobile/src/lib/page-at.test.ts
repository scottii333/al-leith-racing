import { pageAt, scrolledFromStart } from './page-at';

describe('scrolledFromStart', () => {
  const at = (x: number) => ({
    contentOffset: { x },
    contentSize: { width: 1170 },
    layoutMeasurement: { width: 390 },
  });

  it('is the distance from the left in English', () => {
    expect(scrolledFromStart(at(0), false)).toBe(0);
    expect(scrolledFromStart(at(390), false)).toBe(390);
  });

  it('is the distance from the right in Arabic, where the first page is', () => {
    expect(scrolledFromStart(at(780), true)).toBe(0);
    expect(scrolledFromStart(at(0), true)).toBe(780);
  });
});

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
