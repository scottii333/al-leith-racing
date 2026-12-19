import { Pressable, Text, View } from 'react-native';

import { AddPill } from '@/components/ui/add-pill';
import { DropdownCard } from '@/components/ui/dropdown-card';
import { Icon } from '@/components/ui/icon';
import { usePopupAnchor } from '@/components/ui/use-popup-anchor';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { AdminChoice } from '@/lib/api/admin-content-wins';

/** Our server takes at most five trainers for one win. */
export const MAX_WIN_TRAINERS = 5;

type WinTrainersFieldProps = {
  trainers: readonly AdminChoice[];
  /** The ids chosen so far, in the order they were chosen. */
  chosen: readonly string[];
  onChange: (ids: string[]) => void;
};

/** The Team trainers of a win: a chip for each with an x, and "+ Trainer" to choose another from those shown. */
export function WinTrainersField({ trainers, chosen, onChange }: WinTrainersFieldProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { boxRef, anchor, open, close } = usePopupAnchor();
  const left = trainers.filter((trainer) => !trainer.hidden && !chosen.includes(trainer.id));
  const mayAdd = left.length > 0 && chosen.length < MAX_WIN_TRAINERS;
  return (
    <View className="gap-xs">
      <Text className="text-label text-foreground">{t('adminContent.wins.trainers')}</Text>
      <View className="flex-row flex-wrap items-center gap-sm">
        {chosen.map((id) => {
          const name = trainers.find((trainer) => trainer.id === id)?.name ?? '';
          return (
            <View
              key={id}
              className="min-h-touch flex-row items-center gap-xs rounded-full border border-hairline bg-surface ps-md"
            >
              <Text className="text-label font-semibold text-foreground">{name}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('adminContent.wins.removeTrainer', { name })}
                onPress={() => onChange(chosen.filter((other) => other !== id))}
                className="min-h-touch min-w-touch items-center justify-center active:opacity-70"
              >
                <Icon name="close" size={14} color={theme.muted} />
              </Pressable>
            </View>
          );
        })}
        {mayAdd ? (
          <View ref={boxRef} collapsable={false}>
            <AddPill title={t('adminContent.wins.trainer')} onPress={open} />
          </View>
        ) : null}
      </View>
      {anchor ? (
        <DropdownCard
          anchor={anchor}
          rows={left.map((trainer) => ({ id: trainer.id, label: trainer.name }))}
          selected={undefined}
          label={t('adminContent.wins.trainers')}
          onPick={(index) => {
            close();
            const picked = left[index];
            if (picked) onChange([...chosen, picked.id]);
          }}
          onClose={close}
        />
      ) : null}
    </View>
  );
}
