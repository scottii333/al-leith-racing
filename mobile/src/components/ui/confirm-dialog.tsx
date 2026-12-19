import { GlassView } from 'expo-glass-effect';
import { useEffect } from 'react';
import { BackHandler, Pressable, Text, useWindowDimensions, View } from 'react-native';

import { radius, size } from '@/constants/theme';
import { useLiquidGlass } from '@/hooks/use-liquid-glass';

const LARGE_TEXT = 1.3;

type ConfirmDialogProps = {
  visible: boolean;
  /** The question, already translated. It is the only text, as drawn on the canvas. */
  title: string;
  cancelLabel: string;
  confirmLabel: string;
  /** Also runs on Android's Back. A tap outside the card does nothing, so a miss is never an answer. */
  onCancel: () => void;
  onConfirm: () => void;
};

/** A two-answer question over the page, in Liquid Glass or a solid card (decision 0084). It is not a Modal, so the glass shows the page behind it. */
export function ConfirmDialog({
  visible,
  title,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const glass = useLiquidGlass();
  // With large text the two answers sit one above the other, so neither word is squeezed.
  const stacked = useWindowDimensions().fontScale > LARGE_TEXT;

  useEffect(() => {
    if (!visible) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onCancel();
      return true;
    });
    return () => back.remove();
  }, [visible, onCancel]);

  const content = (
    <View className="gap-md p-md">
      <Text
        accessibilityRole="header"
        className="px-sm pt-sm text-center text-button text-foreground"
      >
        {title}
      </Text>
      <View className={`gap-sm ${stacked ? 'flex-col-reverse' : 'flex-row'}`}>
        <DialogButton label={cancelLabel} onPress={onCancel} />
        <DialogButton label={confirmLabel} onPress={onConfirm} bold />
      </View>
    </View>
  );

  if (!visible) return null;
  return (
    <View
      accessibilityViewIsModal
      className="absolute inset-0 z-50 items-center justify-center px-lg"
    >
      <View className="absolute inset-0 bg-hero-scrim opacity-40" />
      <View role="alertdialog" accessibilityLabel={title} style={{ width: size.dialog }}>
        {glass ? (
          <GlassView
            glassEffectStyle="regular"
            colorScheme="auto"
            style={{ borderRadius: radius.hero }}
          >
            {content}
          </GlassView>
        ) : (
          <View className="rounded-hero bg-surface">{content}</View>
        )}
      </View>
    </View>
  );
}

function DialogButton({
  label,
  onPress,
  bold = false,
}: {
  label: string;
  onPress: () => void;
  bold?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-control flex-1 items-center justify-center rounded-full bg-tint px-sm active:opacity-70"
    >
      <Text className={`text-body text-foreground ${bold ? 'font-semibold' : ''}`}>{label}</Text>
    </Pressable>
  );
}
