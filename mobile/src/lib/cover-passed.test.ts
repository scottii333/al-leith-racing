import { coverPassed } from './cover-passed';

describe('coverPassed', () => {
  it('stays false while some of the photo still shows below the top bar', () => {
    expect(coverPassed(0, 400, 100)).toBe(false);
    expect(coverPassed(299, 400, 100)).toBe(false);
  });

  it('turns true as soon as the photo is fully behind the top bar', () => {
    expect(coverPassed(300, 400, 100)).toBe(true);
    expect(coverPassed(1200, 400, 100)).toBe(true);
  });

  it('stays false when the page bounces down past its top', () => {
    expect(coverPassed(-60, 400, 100)).toBe(false);
  });
});
