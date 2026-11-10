import { Pressable, Text, View } from 'react-native';

type SheetHeaderProps = {
  title: string;
  cancel: string;
  onCancel: () => void;
  action: string;
  onAction: () => void;
  /** For screen tests. */
  actionTestID?: string;
};

/** The top of a form sheet, like the phone's own: Cancel, the title, and the main action. */
export function SheetHeader({
  title,
  cancel,
  onCancel,
  action,
  onAction,
  actionTestID,
}: SheetHeaderProps) {
  return (
    <View className="flex-row items-center gap-xs px-md py-sm">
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
        onPress={onAction}
        className="min-h-touch justify-center rounded-full bg-primary px-md active:opacity-70"
      >
        <Text className="text-label font-semibold text-on-primary">{action}</Text>
      </Pressable>
    </View>
  );
}
