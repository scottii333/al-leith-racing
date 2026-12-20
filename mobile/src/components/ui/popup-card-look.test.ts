import { palette } from '@/constants/theme';

import { popupCardLook } from './popup-card-look';

const ink = palette.light.foreground;

describe('popupCardLook', () => {
  it('uses the fill and the edge of the input boxes', () => {
    const look = popupCardLook(ink);
    expect(look.cardClass).toBe('bg-field');
    expect(look.edgeClass).toBe('border border-field-edge');
  });

  it('tints only the chosen tile, with the text colour', () => {
    const look = popupCardLook(ink);
    expect(look.tileStyle(false)).toBeUndefined();
    expect(look.tileStyle(true)?.backgroundColor).toMatch(/^rgba\(/);
  });
});
