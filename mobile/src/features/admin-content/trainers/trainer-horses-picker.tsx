import { useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, ScrollView, Text, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { LoadProblem } from '@/components/ui/load-problem';
import { SearchBar } from '@/components/ui/search-bar';
import { SheetHeader } from '@/components/ui/sheet-header';
import { useSheetBottom } from '@/hooks/use-sheet-bottom';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { type PickableHorse, usePickableHorses } from '@/lib/api/admin-content-trainers-horses';
import { loadState } from '@/lib/api/load-state';

import { TrainerListShapes } from './trainer-shapes';
import {
  horseLabel,
  matchHorses,
  MAX_TRAINER_HORSES,
  pickerOrder,
  toggleHorse,
} from './trainer-horses-pick';

type PickerProps = {
  /** The horses the trainer has now, in order. */
  chosen: readonly string[];
  /** Keeps the choice (Done). */
  onDone: (horseIds: string[]) => void;
  /** Leaves the choice as it was (Cancel). */
  onCancel: () => void;
};

/** Pick the horses a trainer trains from the stable's shown horses; the first ones ticked stay first. */
export function TrainerHorsesPicker({ chosen, onDone, onCancel }: PickerProps) {
  const { t } = useTranslation();
  const bottom = useSheetBottom();
  const server = usePickableHorses(true);
  const slow = useSlowWait(server.waiting);
  const state = loadState({ loaded: server.horses !== undefined, slow, failed: server.failed });
  const [picked, setPicked] = useState<string[]>([...chosen]);
  const [query, setQuery] = useState('');
  // Fixed when the horses arrive, so a row never jumps away from the finger while it is ticked.
  const order = useMemo(() => pickerOrder(server.horses ?? [], chosen), [server.horses, chosen]);

  // The picker takes the form's place without a page of its own, so Android's Back would close the form.
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onCancel();
      return true;
    });
    return () => back.remove();
  }, [onCancel]);

  return (
    <View className="flex-1 bg-background">
      <SheetHeader
        title={t('adminContent.rows.horses')}
        cancel={t('admin.cancel')}
        onCancel={onCancel}
        action={t('adminContent.trainers.horses.done')}
        onAction={() => onDone(picked)}
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-lg self-center px-md pt-sm"
        contentContainerStyle={{ width: '100%', paddingBottom: bottom }}
      >
        {state === 'problem' ? (
          <LoadProblem title={t('horses.cantLoad')} onRetry={server.reload} />
        ) : (
          <>
            <SearchBar
              placeholder={t('adminContent.horses.search')}
              value={query}
              onChangeText={setQuery}
            />
            <Text className="px-xs text-caption text-muted">
              {t('adminContent.trainers.horses.selected', { count: String(picked.length) })}
            </Text>
            {state === 'shimmer' ? <TrainerListShapes /> : null}
            {state === 'ready' ? (
              <HorseRows
                horses={matchHorses(order, query)}
                picked={picked}
                onToggle={(id) => setPicked((now) => toggleHorse(now, id))}
              />
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

type RowsProps = {
  horses: readonly PickableHorse[];
  picked: readonly string[];
  onToggle: (id: string) => void;
};

function HorseRows({ horses, picked, onToggle }: RowsProps) {
  const { t } = useTranslation();
  if (horses.length === 0) {
    return <Text className="text-body text-muted">{t('adminContent.horses.noMatch')}</Text>;
  }
  const full = picked.length >= MAX_TRAINER_HORSES;
  return (
    <View className="overflow-hidden rounded-card border border-hairline bg-surface">
      {horses.map((horse, index) => {
        const on = picked.includes(horse.id);
        return (
          <HorseRow
            key={horse.id}
            label={horseLabel(horse)}
            on={on}
            off={full && !on}
            first={index === 0}
            onPress={() => onToggle(horse.id)}
          />
        );
      })}
    </View>
  );
}

type RowProps = { label: string; on: boolean; off: boolean; first: boolean; onPress: () => void };

function HorseRow({ label, on, off, first, onPress }: RowProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: on, disabled: off }}
      disabled={off}
      onPress={onPress}
      className={`min-h-row flex-row items-center gap-compact px-md py-xs active:opacity-70 ${first ? '' : 'border-t border-hairline'} ${off ? 'opacity-40' : ''}`}
    >
      <View
        accessible={false}
        className={`h-lg w-lg items-center justify-center rounded-full border-2 ${on ? 'border-primary bg-primary' : 'border-border'}`}
      >
        {on ? <Icon name="check" size={14} color={theme['on-primary']} /> : null}
      </View>
      <Text className={`flex-1 text-body ${on ? 'font-semibold' : ''} text-foreground`}>
        {label}
      </Text>
    </Pressable>
  );
}
