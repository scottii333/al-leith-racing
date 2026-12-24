import { cssInterop } from 'nativewind';
import { type ComponentProps, useEffect, useRef } from 'react';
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

/**
 * Gives the form's scroll and brings the line above the boxes into view when it appears. Otherwise
 * a person typing in a lower box taps Save and sees nothing happen.
 */
export function useScrollToLine(line: string | undefined) {
  const scroll = useRef<KeyboardAwareScrollViewRef>(null);
  useEffect(() => {
    if (line) scroll.current?.scrollTo({ y: 0, animated: true });
  }, [line]);
  return scroll;
}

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
