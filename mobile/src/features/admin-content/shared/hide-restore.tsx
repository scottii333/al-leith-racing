import { Pressable, Text, View } from 'react-native';

import { SettingsGroup, SettingsRow } from '@/features/settings/settings-rows';
import { useTranslation } from '@/i18n';

import type { HideKind } from './content-kind';
import { HiddenPill } from './hidden-pill';

type HideRowProps = {
  kind: HideKind;
  /** True when the item is hidden: the row then brings it back. */
  hidden: boolean;
  /** Opens the ask first (`askVisibility`); the row never changes anything itself. */
  onPress: () => void;
};

/** The last row of an editor: red "Hide trainer", or "Restore horse" on a hidden item, as the canvas draws them. */
export function HideRow({ kind, hidden, onPress }: HideRowProps) {
  const { t } = useTranslation();
  const action = hidden ? 'restore' : 'hide';
  return (
    <SettingsGroup>
      <SettingsRow
        label={t(`adminContent.${action}.${kind}.row`)}
        icon={hidden ? 'eye' : 'eye-slash'}
        kind="action"
        danger={!hidden}
        onPress={onPress}
      />
    </SettingsGroup>
  );
}

/** The card at the top of a hidden item's editor: the "Hidden" pill and a Restore button (the trainer editor). */
export function HiddenBar({ onRestore }: { onRestore: () => void }) {
  const { t } = useTranslation();
  const word = t('adminContent.restoreButton');
  return (
    <View className="min-h-row flex-row items-center justify-between rounded-card border border-hairline bg-surface px-md py-xs">
      <HiddenPill />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={word}
        onPress={onRestore}
        className="min-h-touch justify-center rounded-full border border-primary px-md active:opacity-70"
      >
        <Text className="text-label font-semibold text-primary">{word}</Text>
      </Pressable>
    </View>
  );
}
