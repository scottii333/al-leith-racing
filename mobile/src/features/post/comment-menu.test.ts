import { ActionSheetIOS, Alert, Platform } from 'react-native';

import { showMenu } from './comment-menu';

const edit = jest.fn();
const remove = jest.fn();
const choices = [
  { text: 'Edit', onPress: edit },
  { text: 'Delete', onPress: remove, destructive: true },
];

afterEach(() => jest.restoreAllMocks());

describe('showMenu', () => {
  it('opens the iPhone action sheet with Cancel last and Delete in red', () => {
    Platform.OS = 'ios';
    const sheet = jest
      .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
      .mockImplementation((_, done) => done(1));
    showMenu('Your comment', choices, 'Cancel');
    expect(sheet).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Your comment',
        options: ['Edit', 'Delete', 'Cancel'],
        cancelButtonIndex: 2,
        destructiveButtonIndex: [1],
      }),
      expect.any(Function),
    );
    expect(remove).toHaveBeenCalledTimes(1);
    expect(edit).not.toHaveBeenCalled();
  });

  it('does nothing when Cancel is chosen', () => {
    Platform.OS = 'ios';
    jest
      .spyOn(ActionSheetIOS, 'showActionSheetWithOptions')
      .mockImplementation((_, done) => done(2));
    showMenu('Your comment', choices, 'Cancel');
    expect(edit).not.toHaveBeenCalled();
  });

  it('uses an alert on Android', () => {
    Platform.OS = 'android';
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    showMenu('Comment by Karl Burke', choices, 'Cancel');
    expect(alert).toHaveBeenCalledWith('Comment by Karl Burke', undefined, [
      expect.objectContaining({ text: 'Edit' }),
      expect.objectContaining({ text: 'Delete', style: 'destructive' }),
      { text: 'Cancel', style: 'cancel' },
    ]);
    Platform.OS = 'ios';
  });
});
