import { useEffect } from 'react';
import { AccessibilityInfo, Platform, Text } from 'react-native';

type ErrorTextProps = {
  /** The message, already translated. Nothing is shown when it is empty. */
  text: string | undefined;
  className?: string;
};

/**
 * A form's error message, read aloud the moment it appears (WCAG 4.1.3). Android reads it through
 * the live region; iPhone ignores live regions, so it is announced there directly.
 */
export function ErrorText({ text, className }: ErrorTextProps) {
  useEffect(() => {
    if (text && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(text);
  }, [text]);

  if (!text) return null;
  return (
    <Text
      selectable
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className={`text-caption text-error ${className ?? ''}`}
    >
      {text}
    </Text>
  );
}
