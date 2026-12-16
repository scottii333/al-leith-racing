import { palette } from '@/constants/theme';

import { menuActions, menuColors, type MoreAction } from './more-menu-actions';

const actions: MoreAction[] = [
  { id: 'edit', label: 'Edit race', icon: 'pencil' },
  { id: 'remove', label: 'Remove race', icon: 'trash', destructive: true },
];

describe('menuActions', () => {
  it('gives the iPhone its symbols and marks the red choice', () => {
    expect(menuActions(actions)).toEqual([
      { id: 'edit', title: 'Edit race', image: 'pencil' },
      { id: 'remove', title: 'Remove race', image: 'trash', attributes: { destructive: true } },
    ]);
  });

  it('keeps the order it was given', () => {
    expect(menuActions([...actions].reverse()).map((action) => action.id)).toEqual([
      'remove',
      'edit',
    ]);
  });
});

describe('menuColors', () => {
  it.each(['light', 'dark'] as const)(
    'paints the %s menu in our card, text and error colours',
    (scheme) => {
      const theme = palette[scheme];
      const colors = menuColors(theme);
      expect(colors.surfaceContainer).toBe(theme.surface);
      expect(colors.surfaceContainerLow).toBe(theme.surface);
      expect(colors.surfaceTint).toBe(theme.surface);
      expect(colors.onSurface).toBe(theme.foreground);
      expect(colors.error).toBe(theme.error);
    },
  );

  it('leaves no surface role to the wallpaper', () => {
    const colors = menuColors(palette.light);
    const surfaces = Object.keys(colors).filter((role) => role.startsWith('surface'));
    expect(surfaces.sort()).toEqual([
      'surface',
      'surfaceContainer',
      'surfaceContainerHigh',
      'surfaceContainerHighest',
      'surfaceContainerLow',
      'surfaceContainerLowest',
      'surfaceTint',
    ]);
  });
});
