import { Alert } from 'react-native';

import { showMenu } from './comment-menu';

const edit = jest.fn();
const remove = jest.fn();
const choices = [
  { text: 'Edit', onPress: edit },
  { text: 'Delete', onPress: remove, destructive: true },
];

afterEach(() => jest.restoreAllMocks());

describe('showMenu', () => {
  it('opens an alert with the title, Delete in red and Cancel last', () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    showMenu('Comment by Karl Burke', choices, 'Cancel');
    expect(alert).toHaveBeenCalledWith('Comment by Karl Burke', undefined, [
      expect.objectContaining({ text: 'Edit', onPress: edit }),
      expect.objectContaining({ text: 'Delete', onPress: remove, style: 'destructive' }),
      { text: 'Cancel', style: 'cancel' },
    ]);
  });
});
