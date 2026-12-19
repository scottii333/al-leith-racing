import { palette } from '@/constants/theme';

import { popupCardLook } from './popup-card-look';

const ink = palette.light.foreground;

describe('popupCardLook', () => {
  it('paints a solid card and a solid chosen tile when there is no glass', () => {
    const look = popupCardLook(false, ink);
    expect(look.cardClass).toBe('bg-surface');
    expect(look.tileClass(true)).toBe('bg-field');
    expect(look.tileClass(false)).toBe('');
    expect(look.tileStyle(true)).toBeUndefined();
  });

  it('paints nothing solid on glass, only a faint tint on the chosen tile', () => {
    const look = popupCardLook(true, ink);
    expect(look.cardClass).toBe('');
    expect(look.tileClass(true)).toBe('');
    expect(look.tileStyle(false)).toBeUndefined();
    expect(look.tileStyle(true)?.backgroundColor).toMatch(/^rgba\(/);
  });
});
