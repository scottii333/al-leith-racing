import { useState } from 'react';
import { ActivityIndicator, type LayoutChangeEvent, Pressable, Text, View } from 'react-native';

import { spacing } from '@/constants/theme';
import { backOnce } from '@/hooks/use-back';
import { usePressOnce } from '@/hooks/use-press-once';
import { useSheetTop } from '@/hooks/use-sheet-top';
import { useTheme } from '@/hooks/use-theme';

type SheetHeaderProps = {
  title: string;
  cancel: string;
  onCancel: () => void;
  action: string;
  /** May return a promise: the action then shows a spinner and ignores taps until it ends. */
  onAction: () => unknown;
  /** For screen tests. */
  actionTestID?: string;
  /** True while the action has nothing to do, such as an edit with nothing changed. */
  actionOff?: boolean;
};

/** The top of a form sheet, like the phone's own: Cancel, the title, and the main action. */
export function SheetHeader({
  title,
  cancel,
  onCancel,
  action,
  onAction,
  actionTestID,
  actionOff = false,
}: SheetHeaderProps) {
  const top = useSheetTop(spacing.sm);
  const theme = useTheme();
  const { busy, press } = usePressOnce(onAction);
  // Both sides get the wider one's width, so the title sits in the middle of the screen. The
  // spinner's narrower button is not measured, or the title would jump while sending.
  const [sides, setSides] = useState({ cancel: 0, action: 0 });
  const measure = (side: 'cancel' | 'action') => (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    if (busy) return;
    setSides((now) => (now[side] === width ? now : { ...now, [side]: width }));
  };
  const sideWidth = Math.max(sides.cancel, sides.action);
  return (
    <View className="flex-row items-center gap-xs px-md py-sm" style={top}>
      <View className="items-start" style={{ minWidth: sideWidth }}>
        <Pressable
          accessibilityRole="button"
          onPress={backOnce(onCancel)}
          onLayout={measure('cancel')}
          className="min-h-touch min-w-touch justify-center px-sm active:opacity-70"
        >
          <Text className="text-label text-primary">{cancel}</Text>
        </Pressable>
      </View>
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        className="flex-1 text-center text-label font-semibold text-foreground"
      >
        {title}
      </Text>
      <View className="items-end" style={{ minWidth: sideWidth }}>
        <Pressable
          onLayout={measure('action')}
          testID={actionTestID}
          accessibilityRole="button"
          accessibilityLabel={action}
          accessibilityState={{ busy, disabled: busy || actionOff }}
          disabled={busy || actionOff}
          // The horse list's Back sits where this button is, so its second tap must not save the form.
          onPress={backOnce(press)}
          className={`min-h-touch justify-center rounded-full bg-primary px-md active:opacity-70 ${actionOff ? 'opacity-40' : ''}`}
        >
          {busy ? (
            <ActivityIndicator color={theme['on-primary']} />
          ) : (
            <Text className="text-label font-semibold text-on-primary">{action}</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}
