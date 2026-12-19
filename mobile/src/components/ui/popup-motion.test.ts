import { POPUP_SPRING, POPUP_START_SCALE, popupFrame, popupOrigin } from './popup-motion';

describe('popupOrigin', () => {
  it('grows from the top corner next to the box when the card is below it', () => {
    expect(popupOrigin(false, false)).toBe('0% 0%');
  });

  it('grows from the bottom corner when the card is above its box', () => {
    expect(popupOrigin(true, false)).toBe('0% 100%');
  });

  it('starts from the right edge in Arabic', () => {
    expect(popupOrigin(false, true)).toBe('100% 0%');
    expect(popupOrigin(true, true)).toBe('100% 100%');
  });
});

describe('popupFrame', () => {
  it('starts small and clear, and ends at full size and fully shown', () => {
    expect(popupFrame(0, false)).toEqual({ opacity: 0, scale: POPUP_START_SCALE });
    expect(popupFrame(1, false)).toEqual({ opacity: 1, scale: 1 });
  });

  it('keeps the opacity inside 0 to 1 when the spring swings past the end', () => {
    expect(popupFrame(1.05, false).opacity).toBe(1);
    expect(popupFrame(-0.02, false).opacity).toBe(0);
  });

  it('is shown at once, without scale, when Reduce Motion is on', () => {
    expect(popupFrame(0, true)).toEqual({ opacity: 1, scale: 1 });
  });

  it('uses the soft spring the owner asked for', () => {
    expect(POPUP_SPRING).toEqual({ damping: 20, stiffness: 260, mass: 0.8 });
  });
});
