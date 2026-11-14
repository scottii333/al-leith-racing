import { useState, type Ref } from 'react';
import {
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';

import { inputText } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Words for the show/hide control. They come from src/messages via the caller. */
type PasswordToggle = {
  /** Visible words: "Show" / "Hide". */
  show: string;
  hide: string;
  /** Spoken by a screen reader: "Show password" / "Hide password". */
  showLabel: string;
  hideLabel: string;
};

type TextFieldProps = Omit<TextInputProps, 'style' | 'className' | 'secureTextEntry'> & {
  label: string;
  /** The error message, already translated. When set, the box turns red and a screen reader reads it out. */
  error?: string;
  /** Passing this makes it a password field with a show/hide control. */
  passwordToggle?: PasswordToggle;
  /** Lets the screen move the cursor into this box. */
  ref?: Ref<TextInputInstance>;
};

export function TextField({
  label,
  error,
  passwordToggle,
  ref,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  const edgeClass = error ? 'border-error' : focused ? 'border-primary' : 'border-border';
  const ringColor = error ? theme.error : theme.primary;

  return (
    <View className="gap-xs">
      <Text className="text-label text-foreground">{label}</Text>

      <View
        className={`min-h-control flex-row items-center rounded-full border px-lg ${edgeClass}`}
        // A thin outline shows while typing, without moving anything on the screen.
        style={{ boxShadow: focused ? `0 0 0 1px ${ringColor}` : undefined }}
      >
        <TextInput
          {...inputProps}
          ref={ref}
          accessibilityLabel={label}
          accessibilityHint={error}
          placeholderTextColor={theme.muted}
          secureTextEntry={passwordToggle ? hidden : false}
          className="flex-1 py-sm text-foreground"
          style={inputText}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
        />

        {passwordToggle ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? passwordToggle.showLabel : passwordToggle.hideLabel}
            onPress={() => setHidden((value) => !value)}
            className="min-h-control min-w-touch items-center justify-center ps-sm"
          >
            <Text className="text-label text-primary">
              {hidden ? passwordToggle.show : passwordToggle.hide}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text
          selectable
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          className="text-caption text-error"
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}
