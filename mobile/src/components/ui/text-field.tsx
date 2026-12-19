import { useState, type Ref } from 'react';
import {
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
  type TextStyle,
} from 'react-native';

import { ErrorText } from '@/components/ui/error-text';
import { fieldBoxClass, fieldBoxStyle, type FieldRadius } from '@/components/ui/field-box';
import { inputText, multilineInputText } from '@/constants/theme';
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
  /** Said after the label in a lighter, thinner colour, such as "(optional)". */
  note?: string;
  /** The corner of the box: 16 by default, 20 for the update's text, a full pill for a comment line. */
  radius?: FieldRadius;
  /** The error message, already translated. When set, the box turns red and a screen reader reads it out. */
  error?: string;
  /** Passing this makes it a password field with a show/hide control. */
  passwordToggle?: PasswordToggle;
  /** Keeps a locked box at full strength, as the canvas draws Change password while it saves. */
  keepFullStrength?: boolean;
  /** Types and aligns the words one way whatever the app's language, for a box that always holds English or Arabic. */
  direction?: 'ltr' | 'rtl';
  /** Lets the screen move the cursor into this box. */
  ref?: Ref<TextInputInstance>;
};

/** The way a box's words run when it is held to one language: its own start side, whatever the screen's. */
function directionStyle(direction: 'ltr' | 'rtl' | undefined): TextStyle | undefined {
  if (!direction) return undefined;
  return { writingDirection: direction, textAlign: direction === 'rtl' ? 'right' : 'left' };
}

function isDimmed(editable: boolean | undefined, keepFullStrength: boolean | undefined) {
  return editable === false && !keepFullStrength;
}

export function TextField({
  label,
  note,
  radius,
  error,
  passwordToggle,
  keepFullStrength,
  direction,
  ref,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  const box = {
    error: Boolean(error),
    focused,
    disabled: isDimmed(inputProps.editable, keepFullStrength),
    radius,
  };

  return (
    <View className="gap-xs">
      <Text className="text-label text-foreground">
        {label}
        {note ? <Text className="font-normal text-muted"> {note}</Text> : null}
      </Text>

      <View
        className={`flex-row ${inputProps.multiline ? 'items-start' : 'items-center'} ${fieldBoxClass(box)}`}
        style={fieldBoxStyle(box, theme)}
      >
        <TextInput
          {...inputProps}
          ref={ref}
          accessibilityLabel={note ? `${label} ${note}` : label}
          accessibilityHint={error}
          placeholderTextColor={theme.muted}
          secureTextEntry={passwordToggle ? hidden : false}
          className="flex-1 py-sm text-foreground"
          style={[inputProps.multiline ? multilineInputText : inputText, directionStyle(direction)]}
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
            className="min-h-control min-w-touch items-center justify-center ps-sm active:opacity-70"
          >
            <Text className="text-label text-primary">
              {hidden ? passwordToggle.show : passwordToggle.hide}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <ErrorText text={error} />
    </View>
  );
}
