import { useEffect } from 'react';
import { AccessibilityInfo, Platform, Pressable, Text, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/icon';
import { palette, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { hideToast, type ToastTone, useToast } from '@/lib/toast';

const ICON = 22;

// Android draws a shadow only from elevation; iPhone only from the shadow values.
const lifted: ViewStyle = {
  elevation: 8,
  shadowColor: palette.light['hero-scrim'],
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.25,
  shadowRadius: 16,
};

/**
 * The short "saved" message at the top of the screen (decision 0071). Put once at the root, so a
 * toast shown as a sheet closes appears on the page below it.
 */
export function ToastHost() {
  const toast = useToast();
  const insets = useSafeAreaInsets();

  // iPhone ignores live regions, so the words are announced directly; Android reads the live region.
  useEffect(() => {
    if (toast && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(toast.text);
  }, [toast]);

  if (!toast) return null;
  return (
    <Animated.View
      key={toast.id}
      entering={FadeInDown}
      exiting={FadeOutUp}
      pointerEvents="box-none"
      className="absolute end-0 start-0 items-center px-md"
      style={{ top: insets.top + spacing.sm }}
    >
      <ToastPill text={toast.text} tone={toast.tone} />
    </Animated.View>
  );
}

/** The pill itself: a tap hides it early. */
function ToastPill({ text, tone }: { text: string; tone: ToastTone }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={hideToast}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className="min-h-touch max-w-form flex-row items-center gap-sm rounded-full bg-primary pe-md ps-compact"
      style={lifted}
    >
      <Icon
        name={tone === 'problem' ? 'warning' : 'check-circle'}
        size={ICON}
        color={theme['on-primary']}
      />
      <Text className="shrink text-label font-semibold text-on-primary" numberOfLines={2}>
        {text}
      </Text>
    </Pressable>
  );
}
