import { nearestRow, offsetOfRow, rowLook, twoDigits, withTime } from './wheel-math';

describe('nearestRow', () => {
  it('rounds a scroll position to the closest row', () => {
    expect(nearestRow(0, 29, 27)).toBe(0);
    expect(nearestRow(43, 29, 27)).toBe(1);
    expect(nearestRow(44, 29, 27)).toBe(2);
  });

  it('stays inside the list when the wheel bounces past an end', () => {
    expect(nearestRow(-40, 29, 27)).toBe(0);
    expect(nearestRow(9999, 29, 27)).toBe(26);
  });

  it('gives row 0 for an empty list', () => {
    expect(nearestRow(100, 29, 0)).toBe(0);
  });
});

describe('offsetOfRow', () => {
  it('is the row number times the row height', () => {
    expect(offsetOfRow(3, 29)).toBe(87);
  });
});

describe('rowLook', () => {
  it('draws the middle row at full strength, as on the canvas', () => {
    expect(rowLook(0)).toEqual({ fontSize: 20, opacity: 1 });
  });

  it('fades the rows the same on both sides, down to the faintest', () => {
    expect(rowLook(-1)).toEqual(rowLook(1));
    expect(rowLook(2)).toEqual({ fontSize: 15.5, opacity: 0.28 });
    expect(rowLook(9)).toEqual({ fontSize: 14, opacity: 0.12 });
  });
});

describe('time helpers', () => {
  it('pads hours and minutes to two digits', () => {
    expect(twoDigits(7)).toBe('07');
    expect(twoDigits(53)).toBe('53');
  });

  it('keeps the day and sets the hour and minute', () => {
    const day = new Date(2026, 11, 18, 9, 30, 45, 500);
    const next = withTime(day, 16, 53);
    expect(next.getDate()).toBe(18);
    expect([next.getHours(), next.getMinutes(), next.getSeconds()]).toEqual([16, 53, 0]);
    expect(day.getHours()).toBe(9);
  });
});
