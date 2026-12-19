import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FormScroll } from '@/components/ui/form-scroll';
import { Icon } from '@/components/ui/icon';
import { SheetHeader } from '@/components/ui/sheet-header';
import { spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SheetFrameProps = {
  title: string;
  cancel: string;
  onCancel: () => void;
  action: string;
  onAction: () => unknown;
  /** True while Save has nothing to do, such as a form with nothing changed. */
  actionOff?: boolean;
  children: ReactNode;
};

/** The admin's form sheets: Cancel, the title and the action on top, the boxes below. */
export function SheetFrame({ children, ...header }: SheetFrameProps) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-background">
      <SheetHeader {...header} />
      <FormScroll
        contentContainerClassName="gap-lg self-center px-md pt-sm tablet:max-w-form"
        contentContainerStyle={{ width: '100%', paddingBottom: insets.bottom + spacing.xl }}
      >
        {children}
      </FormScroll>
    </View>
  );
}

/** A note with a lock, for rules only the server can keep (who may do what, what is recorded). */
export function LockNote({ text }: { text: string }) {
  const theme = useTheme();
  return (
    <View className="flex-row items-center gap-sm rounded-lg bg-tint px-md py-snug">
      <Icon name="lock" size={14} color={theme.foreground} />
      <Text className="flex-1 text-row-note text-foreground">{text}</Text>
    </View>
  );
}
