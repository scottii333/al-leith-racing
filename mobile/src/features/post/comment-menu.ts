import { ActionSheetIOS, Alert, Platform } from 'react-native';

export type MenuChoice = { text: string; onPress: () => void; destructive?: boolean };

/**
 * A short menu: the iPhone's own action sheet, as on the canvas, and an alert on Android, which has
 * no action sheet. The last choice is always Cancel.
 */
export function showMenu(title: string, choices: MenuChoice[], cancel: string) {
  if (Platform.OS !== 'ios') {
    Alert.alert(title, undefined, [
      ...choices.map(({ text, onPress, destructive }) => ({
        text,
        onPress,
        style: destructive ? ('destructive' as const) : undefined,
      })),
      { text: cancel, style: 'cancel' as const },
    ]);
    return;
  }
  ActionSheetIOS.showActionSheetWithOptions(
    {
      title,
      options: [...choices.map((choice) => choice.text), cancel],
      cancelButtonIndex: choices.length,
      destructiveButtonIndex: choices.flatMap((choice, i) => (choice.destructive ? [i] : [])),
    },
    (index) => choices[index]?.onPress(),
  );
}
