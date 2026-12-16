import { ActionSheetIOS, Alert, Platform } from 'react-native';

/** One choice in a menu; a destructive one shows in red. */
export type MenuAction = { label: string; onPress: () => void; destructive?: boolean };

type ActionMenu = {
  /** Shown above the choices, such as the name of what they act on. */
  title: string;
  actions: readonly MenuAction[];
  cancel: string;
  /** The button that opened the menu, so the iPhone's menu opens from it. */
  anchor?: number | null;
};

/** The iPhone's action sheet choices: the actions, then Cancel last, with the red ones marked. */
export function sheetOptions(actions: readonly MenuAction[], cancel: string) {
  return {
    options: [...actions.map((action) => action.label), cancel],
    cancelButtonIndex: actions.length,
    destructiveButtonIndex: actions.flatMap((action, index) => (action.destructive ? [index] : [])),
  };
}

/**
 * A short menu of choices in the phone's own look: the iPhone's action sheet, and Android's dialog,
 * which holds at most two choices besides Cancel.
 */
export function showActionMenu({ title, actions, cancel, anchor }: ActionMenu): void {
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      { title, ...sheetOptions(actions, cancel), anchor: anchor ?? undefined },
      (index) => actions[index]?.onPress(),
    );
    return;
  }
  Alert.alert(title, undefined, [
    ...actions.map((action) => ({
      text: action.label,
      style: action.destructive ? ('destructive' as const) : ('default' as const),
      onPress: action.onPress,
    })),
    { text: cancel, style: 'cancel' },
  ]);
}
