import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, Text, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SheetHeader } from '@/components/ui/sheet-header';
import { spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SheetFrameProps = {
  title: string;
  cancel: string;
  onCancel: () => void;
  action: string;
  onAction: () => void;
  children: ReactNode;
};

/** The admin's form sheets: Cancel, the title and the action on top, the boxes below. */
export function SheetFrame({ children, ...header }: SheetFrameProps) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior="padding">
      <SheetHeader {...header} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerClassName="gap-lg self-center px-md pt-sm tablet:max-w-form"
        contentContainerStyle={{ width: '100%', paddingBottom: insets.bottom + spacing.xl }}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** A note with a lock, for rules only the server can keep (who may do what, what is recorded). */
export function LockNote({ text }: { text: string }) {
  const theme = useTheme();
  return (
    <View className="flex-row items-start gap-sm rounded-card bg-tint px-md py-compact">
      <SymbolView
        name={{ ios: 'lock.fill', android: 'lock' }}
        size={16}
        tintColor={theme.primary}
      />
      <Text className="flex-1 text-caption text-foreground">{text}</Text>
    </View>
  );
}
