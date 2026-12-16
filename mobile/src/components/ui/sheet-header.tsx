import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { spacing } from '@/constants/theme';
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
  return (
    <View className="flex-row items-center gap-xs px-md py-sm" style={top}>
      <Pressable
        accessibilityRole="button"
        onPress={onCancel}
        className="min-h-touch min-w-touch justify-center px-sm active:opacity-70"
      >
        <Text className="text-label text-primary">{cancel}</Text>
      </Pressable>
      <Text
        accessibilityRole="header"
        className="flex-1 text-center text-label font-semibold text-foreground"
      >
        {title}
      </Text>
      <Pressable
        testID={actionTestID}
        accessibilityRole="button"
        accessibilityLabel={action}
        accessibilityState={{ busy, disabled: busy || actionOff }}
        disabled={busy || actionOff}
        onPress={press}
        className={`min-h-touch justify-center rounded-full bg-primary px-md active:opacity-70 ${actionOff ? 'opacity-40' : ''}`}
      >
        {busy ? (
          <ActivityIndicator color={theme['on-primary']} />
        ) : (
          <Text className="text-label font-semibold text-on-primary">{action}</Text>
        )}
      </Pressable>
    </View>
  );
}
