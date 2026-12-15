import { dragOffset, pillOffset, tabAtFinger, toTranslateX } from './pill-offset';

describe('pillOffset', () => {
  it('centres the highlight on the first tab', () => {
    expect(pillOffset(0, 4, 400, 60)).toBe(20);
  });

  it('moves one tab width for each tab further along', () => {
    expect(pillOffset(2, 4, 400, 60)).toBe(220);
  });

  it('hides the highlight when no tab is chosen or the menu is not measured yet', () => {
    expect(pillOffset(-1, 4, 400, 60)).toBeNull();
    expect(pillOffset(0, 4, 0, 60)).toBeNull();
    expect(pillOffset(0, 0, 400, 60)).toBeNull();
  });
});

describe('dragOffset', () => {
  it('centres the highlight under the finger', () => {
    expect(dragOffset(200, 400, 60, false)).toBe(170);
  });

  it('keeps the highlight inside the menu at both ends', () => {
    expect(dragOffset(5, 400, 60, false)).toBe(0);
    expect(dragOffset(399, 400, 60, false)).toBe(340);
  });

  it('measures from the right in Arabic', () => {
    expect(dragOffset(350, 400, 60, true)).toBe(20);
  });
});

describe('tabAtFinger', () => {
  it('finds the tab under the finger', () => {
    expect(tabAtFinger(10, 4, 400, false)).toBe(0);
    expect(tabAtFinger(250, 4, 400, false)).toBe(2);
  });

  it('picks the end tab when the finger slides past either end', () => {
    expect(tabAtFinger(-30, 4, 400, false)).toBe(0);
    expect(tabAtFinger(430, 4, 400, false)).toBe(3);
  });

  it('counts from the right in Arabic', () => {
    expect(tabAtFinger(390, 4, 400, true)).toBe(0);
    expect(tabAtFinger(10, 4, 400, true)).toBe(3);
  });

  it('finds nothing before the menu is measured', () => {
    expect(tabAtFinger(10, 4, 0, false)).toBe(-1);
  });
});

describe('toTranslateX', () => {
  it('moves the other way in Arabic', () => {
    expect(toTranslateX(120, false)).toBe(120);
    expect(toTranslateX(120, true)).toBe(-120);
  });
});
