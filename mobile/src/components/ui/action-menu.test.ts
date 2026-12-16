import { sheetOptions } from './action-menu';

describe('sheetOptions', () => {
  it('puts Cancel last and marks the red choices', () => {
    const actions = [
      { label: 'Edit race', onPress: jest.fn() },
      { label: 'Remove race', onPress: jest.fn(), destructive: true },
    ];
    expect(sheetOptions(actions, 'Cancel')).toEqual({
      options: ['Edit race', 'Remove race', 'Cancel'],
      cancelButtonIndex: 2,
      destructiveButtonIndex: [1],
    });
  });

  it('has only Cancel when there is nothing to do', () => {
    expect(sheetOptions([], 'Cancel')).toEqual({
      options: ['Cancel'],
      cancelButtonIndex: 0,
      destructiveButtonIndex: [],
    });
  });
});
