import { useRef } from 'react';
import type { TextInputInstance } from 'react-native';

/**
 * The keyboard's Next key for a form with several boxes: Next moves to the following box, and the
 * last box shows Done and closes the keyboard. Spread `field(n)` on the n-th box.
 */
export function useNextField(count: number) {
  const boxes = useRef<(TextInputInstance | null)[]>([]);
  return (index: number) => {
    const last = index === count - 1;
    return {
      ref: (box: TextInputInstance | null) => {
        boxes.current[index] = box;
      },
      returnKeyType: last ? ('done' as const) : ('next' as const),
      submitBehavior: last ? ('blurAndSubmit' as const) : ('submit' as const),
      onSubmitEditing: () => boxes.current[index + 1]?.focus(),
    };
  };
}
