import { useEffect, useState } from 'react';
import { KeyboardEvents } from 'react-native-keyboard-controller';

/** True while the on-screen keyboard is open or opening, so the bottom menu can step out of its way. */
export function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // The "will" events come as the keyboard starts to move, on both phones, so the menu leaves with it.
    const shown = KeyboardEvents.addListener('keyboardWillShow', () => setOpen(true));
    const hidden = KeyboardEvents.addListener('keyboardWillHide', () => setOpen(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return open;
}
