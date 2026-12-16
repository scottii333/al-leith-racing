import { palette } from '@/constants/theme';

import { menuActions, type MoreAction } from './more-menu-actions';

const danger = palette.light.error;

const actions: MoreAction[] = [
  { id: 'edit', label: 'Edit race', icon: 'pencil' },
  { id: 'remove', label: 'Remove race', icon: 'trash', destructive: true },
];

describe('menuActions', () => {
  it('gives the iPhone its symbols and marks the red choice', () => {
    expect(menuActions(actions, 'ios', danger)).toEqual([
      { id: 'edit', title: 'Edit race', image: 'pencil' },
      { id: 'remove', title: 'Remove race', image: 'trash', attributes: { destructive: true } },
    ]);
  });

  it('leaves icons out on Android and paints the red choice in our error colour', () => {
    expect(menuActions(actions, 'android', danger)).toEqual([
      { id: 'edit', title: 'Edit race' },
      {
        id: 'remove',
        title: 'Remove race',
        attributes: { destructive: true },
        titleColor: danger,
      },
    ]);
  });

  it('keeps the order it was given', () => {
    const ids = menuActions([...actions].reverse(), 'ios', danger).map((action) => action.id);
    expect(ids).toEqual(['remove', 'edit']);
  });
});
