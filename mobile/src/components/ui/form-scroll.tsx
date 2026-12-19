import { cssInterop } from 'nativewind';
import type { ComponentProps } from 'react';
import {
  KeyboardAwareScrollView,
  type KeyboardAwareScrollViewRef,
} from 'react-native-keyboard-controller';

import { usePopupHost } from '@/components/ui/popup-host';
import { spacing } from '@/constants/theme';

// NativeWind styles only the components it knows, so this scroll view learns the class props once.
cssInterop(KeyboardAwareScrollView, {
  className: 'style',
  contentContainerClassName: 'contentContainerStyle',
});

type FormScrollProps = ComponentProps<typeof KeyboardAwareScrollView>;
export type FormScrollRef = KeyboardAwareScrollViewRef;

/**
 * The scrolling body of every form: it moves the box being typed in above the keyboard, the same
 * way on iPhone and Android and inside sheets (decision 0072). A popup that is open closes when
 * the form starts to scroll, so it never floats away from its box.
 */
export function FormScroll(props: FormScrollProps) {
  const popups = usePopupHost();
  return (
    <KeyboardAwareScrollView
      bottomOffset={spacing.lg}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      {...props}
      onScrollBeginDrag={(event) => {
        popups?.close();
        props.onScrollBeginDrag?.(event);
      }}
    />
  );
}
