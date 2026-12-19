import { rowAccess } from './row-access';

describe('rowAccess', () => {
  it('reads a choice as a radio that is checked or not', () => {
    expect(rowAccess({ kind: 'action', choice: true, selected: true })).toEqual({
      role: 'radio',
      state: { checked: true },
    });
    expect(rowAccess({ kind: 'action', choice: true, selected: false }).state).toEqual({
      checked: false,
    });
    expect(rowAccess({ kind: 'action', choice: true, selected: undefined }).state).toEqual({
      checked: false,
    });
  });

  it('keeps a link and a button as they were, with a selected tick only when asked', () => {
    expect(rowAccess({ kind: 'external', choice: false, selected: undefined })).toEqual({
      role: 'link',
      state: undefined,
    });
    expect(rowAccess({ kind: 'link', choice: false, selected: undefined }).role).toBe('button');
    expect(rowAccess({ kind: 'action', choice: false, selected: true }).state).toEqual({
      selected: true,
    });
  });
});
