import { palette } from '@/constants/theme';

import { faceLook } from './glass-pill-look';

const theme = { foreground: palette.light['hero-ink'] };
const cover = { onPhoto: true, scrim: false, iconOnly: true };

describe('faceLook on a cover', () => {
  it('draws a chip as a white circle with a dark icon, even when glass is available', () => {
    for (const glass of [true, false]) {
      const look = faceLook(glass, { ...cover, chip: true }, theme.foreground);
      expect(look.glass).toBe(false);
      expect(look.solidClass).toBe('bg-hero-button');
      expect(look.color).toBe(palette.dark['hero-button-text']);
      expect(look.solidStyle).toBeDefined();
    }
  });

  it('keeps white glass for a plain icon button on a photo', () => {
    const look = faceLook(true, { ...cover, chip: false }, theme.foreground);
    expect(look.glass).toBe(true);
    expect(look.color).toBe(palette.dark['hero-text']);
  });

  it('ignores chip for a button with words', () => {
    const look = faceLook(true, { ...cover, iconOnly: false, chip: true }, theme.foreground);
    expect(look.color).toBe(palette.dark['hero-text']);
  });
});
