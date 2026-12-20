import { dropdownHeight, firstOffset, scaledHeight, selectedRow } from './dropdown-layout';

const SIZES = { rowHeight: 42, pad: 9 };

describe('dropdownHeight', () => {
  it('draws the six sexes at the canvas height of 270', () => {
    expect(dropdownHeight(6, SIZES)).toBe(270);
  });

  it('draws a short list with only its own rows', () => {
    expect(dropdownHeight(3, SIZES)).toBe(144);
  });

  it('shows five and a half rows of a long list, so it is clear it scrolls', () => {
    expect(dropdownHeight(7, SIZES)).toBe(249);
    expect(dropdownHeight(40, SIZES)).toBe(249);
  });
});

describe('selectedRow', () => {
  const ids = ['colt', 'filly', 'mare'];

  it('finds the chosen option, one lower when a "none" row sits first', () => {
    expect(selectedRow(ids, 'filly', false)).toBe(1);
    expect(selectedRow(ids, 'filly', true)).toBe(2);
  });

  it('marks the "none" row while nothing is chosen', () => {
    expect(selectedRow(ids, undefined, true)).toBe(0);
  });

  it('marks nothing when nothing is chosen and there is no "none" row', () => {
    expect(selectedRow(ids, undefined, false)).toBeUndefined();
  });

  it('marks nothing for a value that is not in the list', () => {
    expect(selectedRow(ids, 'gone', true)).toBeUndefined();
  });
});

describe('firstOffset', () => {
  it('stays at the top when nothing is chosen or the row is near the top', () => {
    expect(firstOffset(undefined, 20, 249, SIZES)).toBe(0);
    expect(firstOffset(1, 20, 249, SIZES)).toBe(0);
  });

  it('puts a row from the middle of a long list in the middle of the card', () => {
    expect(firstOffset(10, 20, 249, SIZES)).toBe(9 + 420 - 103.5);
  });

  it('never scrolls past the end of the list', () => {
    expect(firstOffset(19, 20, 249, SIZES)).toBe(9 * 2 + 20 * 42 - 249);
  });
});

describe('scaledHeight', () => {
  it('keeps the canvas height at the normal text size', () => {
    expect(scaledHeight(42, 1)).toBe(42);
  });

  it('never goes below the canvas height when the text is smaller', () => {
    expect(scaledHeight(42, 0.85)).toBe(42);
  });

  it('grows with larger text', () => {
    expect(scaledHeight(42, 1.5)).toBe(63);
  });
});
