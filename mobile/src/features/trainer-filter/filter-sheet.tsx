import { type ReactNode, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { GlassPill } from '@/components/ui/glass-pill';
import { spacing } from '@/constants/theme';
import { useSheetTop } from '@/hooks/use-sheet-top';
import { useTranslation } from '@/i18n';

type FilterSheetProps<Choice> = {
  visible: boolean;
  title: string;
  /** What is on now. Each opening starts from it, and nothing changes until the Show button. */
  applied: Choice;
  /** What "Clear all" goes back to. Left out where one choice must stay (Races). */
  cleared?: Choice;
  /** The words on the bottom button for the current choice, for example "Show 2 updates". */
  showLabel: (choice: Choice) => string;
  onApply: (choice: Choice) => void;
  onClose: () => void;
  /** The sheet's sections, drawn from the choice being made. */
  children: (choice: Choice, setChoice: (choice: Choice) => void) => ReactNode;
};

/**
 * The one Filter sheet of Updates, Races and Horses (approved design C): Clear all, the title, the
 * sections, and a "Show N …" button that applies and closes. A swipe down (or Back) closes it unchanged.
 */
export function FilterSheet<Choice>(props: FilterSheetProps<Choice>) {
  return (
    <Modal
      visible={props.visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={props.onClose}
    >
      {/* Mounted only while open, so each opening starts from what is applied now. Its own safe
          area, so the bottom gap is the home bar only, not the tab bar the sheet covers. */}
      {props.visible ? (
        <SafeAreaProvider>
          <SheetBody {...props} />
        </SafeAreaProvider>
      ) : null}
    </Modal>
  );
}

function SheetBody<Choice>(props: FilterSheetProps<Choice>) {
  const { title, applied, cleared, showLabel, onApply, onClose, children } = props;
  const insets = useSafeAreaInsets();
  const [choice, setChoice] = useState(applied);
  return (
    <View className="flex-1 bg-background">
      <SheetTop
        title={title}
        onClear={cleared === undefined ? undefined : () => setChoice(cleared)}
        onClose={onClose}
      />
      <ScrollView
        className="flex-1"
        contentContainerClassName="self-center px-edge pb-md tablet:max-w-form"
        contentContainerStyle={{ width: '100%' }}
      >
        {children(choice, setChoice)}
      </ScrollView>
      <View
        className="self-center px-edge pt-sm tablet:max-w-form"
        style={{ width: '100%', paddingBottom: insets.bottom + spacing.md }}
      >
        <Button title={showLabel(choice)} onPress={() => onApply(choice)} />
      </View>
    </View>
  );
}

type SheetTopProps = { title: string; onClear?: () => void; onClose: () => void };

/**
 * iPhone: Clear all, the title in the middle, and Close. Android (as drawn): the title at the start
 * and Clear all at the end; the phone's Back closes the sheet.
 */
function SheetTop({ title, onClear, onClose }: SheetTopProps) {
  const { t } = useTranslation();
  const top = useSheetTop(spacing.sm);
  const clear = onClear ? (
    <Pressable
      accessibilityRole="button"
      onPress={onClear}
      className="min-h-touch justify-center active:opacity-70"
    >
      <Text className="text-body text-primary">{t('trainerFilter.clearAll')}</Text>
    </Pressable>
  ) : null;
  const heading = (
    <Text accessibilityRole="header" className="text-label font-semibold text-foreground">
      {title}
    </Text>
  );

  if (Platform.OS === 'android') {
    return (
      <View className="min-h-touch flex-row items-center gap-sm px-edge py-sm" style={top}>
        <View className="flex-1">{heading}</View>
        {clear}
      </View>
    );
  }
  return (
    <View className="flex-row items-center gap-sm px-edge py-sm">
      <View className="flex-1 items-start">{clear}</View>
      {heading}
      <View className="flex-1 items-end">
        <GlassPill
          label={t('trainerFilter.close')}
          icon={{ ios: 'xmark', android: 'close' }}
          onPress={onClose}
        />
      </View>
    </View>
  );
}
