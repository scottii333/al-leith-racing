import { cssInterop } from 'nativewind';
import type { ComponentProps } from 'react';
import {
  KeyboardAwareScrollView,
  type KeyboardAwareScrollViewRef,
} from 'react-native-keyboard-controller';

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
 * way on iPhone and Android and inside sheets (decision 0072).
 */
export function FormScroll(props: FormScrollProps) {
  return (
    <KeyboardAwareScrollView
      bottomOffset={spacing.lg}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      {...props}
    />
  );
}
