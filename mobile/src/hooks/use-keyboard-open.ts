import { useEffect, useState } from 'react';
import { KeyboardEvents } from 'react-native-keyboard-controller';

/** True while the on-screen keyboard is open or opening, so the bottom menu can step out of its way. */
export function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // The "will" events come as the keyboard starts to move, on both phones, so the menu leaves with it.
    const shown = KeyboardEvents.addListener('keyboardWillShow', () => setOpen(true));
    // Android can correct itself with only a "did show", which must undo the "did hide" below.
    const there = KeyboardEvents.addListener('keyboardDidShow', () => setOpen(true));
    const hidden = KeyboardEvents.addListener('keyboardWillHide', () => setOpen(false));
    // A popup or the lock opening over the keyboard skips the "will hide" event on Android, which left the menu hidden.
    const gone = KeyboardEvents.addListener('keyboardDidHide', () => setOpen(false));
    return () => {
      shown.remove();
      there.remove();
      hidden.remove();
      gone.remove();
    };
  }, []);
  return open;
}
