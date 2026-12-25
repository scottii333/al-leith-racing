import { wantsOlder } from './use-older-updates';

const middle = { last: 'u-51', reached: undefined, shown: 50, filtering: false };

describe('wantsOlder', () => {
  it('waits until the reader nears the end', () => {
    expect(wantsOlder(middle)).toBe(false);
    expect(wantsOlder({ ...middle, reached: 'u-51' })).toBe(true);
  });

  it('waits again once older updates stand below the one that was last', () => {
    expect(wantsOlder({ ...middle, last: 'u-1', shown: 100, reached: 'u-51' })).toBe(false);
  });

  it('goes on when an older page added nothing to a filtered list, whose last update stays the same', () => {
    expect(wantsOlder({ last: 'u-51', reached: 'u-51', shown: 20, filtering: true })).toBe(true);
  });

  it('looks further by itself while a search or filter found little or nothing', () => {
    expect(wantsOlder({ ...middle, last: undefined, shown: 0, filtering: true })).toBe(true);
    expect(wantsOlder({ ...middle, shown: 4, filtering: true })).toBe(true);
    expect(wantsOlder({ ...middle, shown: 5, filtering: true })).toBe(false);
  });

  it('asks for nothing more by itself in a short or empty feed without a filter', () => {
    expect(wantsOlder({ ...middle, shown: 2 })).toBe(false);
    expect(wantsOlder({ ...middle, last: undefined, shown: 0 })).toBe(false);
  });
});
