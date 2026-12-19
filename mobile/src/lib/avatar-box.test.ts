import { avatarBox } from './avatar-box';

describe('avatarBox', () => {
  it('makes a circle with the logo at 60% of it', () => {
    expect(avatarBox({ size: 56 })).toEqual({ height: 56, corner: 28, logo: 34 });
    expect(avatarBox({ size: 32 })).toEqual({ height: 32, corner: 16, logo: 19 });
  });

  it('keeps the corner a card asks for, and sizes the logo by the shorter side', () => {
    expect(avatarBox({ size: 140, height: 100, corner: 16 })).toEqual({
      height: 100,
      corner: 16,
      logo: 60,
    });
  });

  it('fills the width of a card with square corners unless told, using its height for the logo', () => {
    expect(avatarBox({ size: '100%', height: 120 })).toEqual({ height: 120, corner: 0, logo: 72 });
  });
});
