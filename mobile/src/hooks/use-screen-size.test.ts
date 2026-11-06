import { screenSize } from './use-screen-size';

describe('screenSize', () => {
  it('treats a phone as neither tablet nor wide', () => {
    expect(screenSize(402)).toMatchObject({ isTablet: false, isWide: false });
  });

  it('treats an upright iPad mini as a tablet but not wide', () => {
    expect(screenSize(744)).toMatchObject({ isTablet: true, isWide: false });
  });

  it('treats a sideways tablet as wide', () => {
    expect(screenSize(1133)).toMatchObject({ isTablet: true, isWide: true });
  });
});
