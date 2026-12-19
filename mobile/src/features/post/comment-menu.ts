import { Alert } from 'react-native';

export type MenuChoice = { text: string; onPress: () => void; destructive?: boolean };

/**
 * A short menu as the phone's own alert, which the canvas draws centred with stacked buttons. The last
 * choice is always Cancel.
 */
export function showMenu(title: string, choices: MenuChoice[], cancel: string) {
  Alert.alert(title, undefined, [
    ...choices.map(({ text, onPress, destructive }) => ({
      text,
      onPress,
      style: destructive ? ('destructive' as const) : undefined,
    })),
    { text: cancel, style: 'cancel' as const },
  ]);
}
