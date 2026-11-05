import { safePadding } from './use-safe-padding';

describe('safePadding', () => {
  it('adds the wanted gap below the notch and above the home bar', () => {
    const insets = { top: 59, bottom: 34, left: 0, right: 0 };
    expect(safePadding(insets, { top: 16, bottom: 24, side: 24 })).toEqual({
      paddingTop: 75,
      paddingBottom: 58,
      paddingLeft: 24,
      paddingRight: 24,
    });
  });

  it('keeps clear of a cutout wider than the wanted side gap', () => {
    const insets = { top: 0, bottom: 21, left: 47, right: 47 };
    expect(safePadding(insets, { side: 24 })).toMatchObject({ paddingLeft: 47, paddingRight: 47 });
  });

  it('adds nothing to an edge that was not asked for', () => {
    const insets = { top: 59, bottom: 34, left: 0, right: 0 };
    expect(safePadding(insets, { top: 8, side: 24 })).toMatchObject({
      paddingTop: 67,
      paddingBottom: 0,
    });
  });

  it('works on a phone with no notch at all', () => {
    const insets = { top: 0, bottom: 0, left: 0, right: 0 };
    expect(safePadding(insets, { top: 8, side: 24 })).toEqual({
      paddingTop: 8,
      paddingBottom: 0,
      paddingLeft: 24,
      paddingRight: 24,
    });
  });
});
