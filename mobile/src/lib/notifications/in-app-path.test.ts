import { inAppPath } from './in-app-path';

describe('inAppPath', () => {
  it('accepts a page of the app', () => {
    expect(inAppPath('/members/races')).toBe('/members/races');
    expect(inAppPath('/members/post/burke-good-heart')).toBe('/members/post/burke-good-heart');
    expect(inAppPath('/win/dubai-world-cup_2024')).toBe('/win/dubai-world-cup_2024');
  });

  it('refuses websites, other apps and anything that is not a page', () => {
    expect(inAppPath('https://example.com')).toBeUndefined();
    expect(inAppPath('//example.com/x')).toBeUndefined();
    expect(inAppPath('javascript:alert(1)')).toBeUndefined();
    expect(inAppPath('members/races')).toBeUndefined();
    expect(inAppPath('/members/races?x=1')).toBeUndefined();
    expect(inAppPath(undefined)).toBeUndefined();
    expect(inAppPath(42)).toBeUndefined();
  });
});
