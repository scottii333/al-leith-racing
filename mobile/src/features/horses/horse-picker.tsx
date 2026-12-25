import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { EmptyBlock } from '@/components/ui/empty-block';
import { fieldBoxClass, fieldBoxStyle } from '@/components/ui/field-box';
import { LoadProblem } from '@/components/ui/load-problem';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { inputText, spacing } from '@/constants/theme';
import { pluralForm } from '@/features/races/race-text';
import { backOnce } from '@/hooks/use-back';
import { useInputColors } from '@/hooks/use-input-colors';
import { useSheetTop } from '@/hooks/use-sheet-top';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { Loadable } from '@/lib/api/load-state';
import type { StableHorse } from '@/lib/data/stable-horses';

import { PICKER_CIRCLE } from './horse-circles';
import { HorsePhoto } from './horse-photo';

type HorsePickerProps = {
  horses: readonly StableHorse[];
  /** Where the horses stand, as they come from our server. */
  load: Loadable;
  /** The horse chosen before, ticked when the page opens. */
  value?: string;
  onPick: (key: string) => void;
  onClose: () => void;
  /** Opens the Add horse form; the empty picker offers it, so a trainer with no horse is not stuck. */
  onAdd: () => void;
};

/**
 * Our own page for choosing one of your horses, with photos, search and "Use …" to confirm
 * (approved in the 2026-11-09 preview). It opens inside the form's sheet, because a second sheet on
 * top does not open reliably.
 */
export function HorsePicker({ horses, load, value, onPick, onClose, onAdd }: HorsePickerProps) {
  const { t, language } = useTranslation();
  const insets = useSafeAreaInsets();
  const top = useSheetTop(spacing.md);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState(value);
  const shown = useMemo(() => {
    const words = query.trim().toLowerCase();
    return words ? horses.filter((horse) => horse.name.toLowerCase().includes(words)) : horses;
  }, [horses, query]);
  const chosen = horses.find((horse) => horse.key === picked);
  const none = load.state === 'ready' && horses.length === 0;

  return (
    <View className="flex-1 gap-md bg-background px-md pt-md" style={top}>
      <View className="flex-row items-start gap-sm">
        <View className="flex-1 gap-xs">
          <Text accessibilityRole="header" className="font-display text-title text-foreground">
            {t('horsePicker.title')}
          </Text>
          {/* No count until the horses are in, so it never says "No horses" by mistake. */}
          {load.state === 'ready' && !none ? (
            <Text className="text-caption text-muted">
              {t(`horses.count.${pluralForm(shown.length, language)}`, {
                count: String(shown.length),
              })}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={backOnce(onClose)}
          className="min-h-touch justify-center px-sm active:opacity-70"
        >
          <Text className="text-label text-primary">{t('horsePicker.back')}</Text>
        </Pressable>
      </View>
      {none ? (
        <EmptyBlock
          icon="horse"
          text={t('horses.empty')}
          action={{ label: t('addHorse.short'), onPress: onAdd, testID: 'picker-add-horse' }}
        />
      ) : (
        <>
          <SearchBox value={query} onChange={setQuery} />
          <FlatList
            data={load.state === 'ready' ? shown : []}
            numColumns={2}
            keyExtractor={(horse) => horse.key}
            keyboardShouldPersistTaps="handled"
            columnWrapperClassName="gap-sm"
            contentContainerClassName="grow gap-sm pb-md"
            renderItem={({ item }) => (
              <HorseTile
                horse={item}
                on={item.key === picked}
                onPress={() => setPicked(item.key)}
              />
            )}
            ListEmptyComponent={<NoTiles load={load} />}
          />
        </>
      )}
      {none ? null : (
        <View style={{ paddingBottom: insets.bottom + spacing.sm }}>
          <Button
            title={chosen ? t('horsePicker.use', { horse: chosen.name }) : t('horsePicker.title')}
            disabled={!chosen}
            onPress={() => {
              if (chosen) onPick(chosen.key);
            }}
          />
        </View>
      )}
    </View>
  );
}

// The canvas search box is 46 high, two less than a form box.
const SEARCH_HEIGHT = 46;

function SearchBox({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const inputColors = useInputColors();
  const [focused, setFocused] = useState(false);
  const box = { focused };
  return (
    <View
      className={`justify-center ${fieldBoxClass(box)}`}
      style={{ ...fieldBoxStyle(box, theme), minHeight: SEARCH_HEIGHT }}
    >
      <TextInput
        accessibilityLabel={t('horsePicker.search')}
        placeholder={t('horsePicker.search')}
        {...inputColors}
        value={value}
        onChangeText={onChange}
        autoCorrect={false}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="py-sm text-foreground"
        style={inputText}
      />
    </View>
  );
}

/** What takes the tiles' place: the note for a search with no match, two tile shapes while loading, or the problem with Try again. */
function NoTiles({ load }: { load: Loadable }) {
  const { t } = useTranslation();
  if (load.state === 'ready') {
    return <EmptyBlock icon="search" text={t('horsePicker.none')} muted />;
  }
  if (load.state === 'problem') {
    return <LoadProblem title={t('horses.cantLoad')} onRetry={load.retry} />;
  }
  if (load.state !== 'shimmer') return null;
  return (
    <Skeleton>
      <View className="flex-row gap-sm" style={{ height: TILE_HEIGHT }}>
        <SkeletonBlock className="h-full flex-1 rounded-lg" />
        <SkeletonBlock className="h-full flex-1 rounded-lg" />
      </View>
    </Skeleton>
  );
}

// The canvas tile: 159 tall, with a name bar at least 37 high that grows with the text size.
const TILE_HEIGHT = 159;
const NAME_BAR = 37;

function HorseTile({
  horse,
  on,
  onPress,
}: {
  horse: StableHorse;
  on: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      testID="horse-picker-tile"
      accessibilityRole="radio"
      accessibilityLabel={horse.name}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      className={`flex-1 overflow-hidden rounded-lg active:opacity-70 ${on ? 'border-2 border-primary' : 'border border-hairline'}`}
      style={{ height: TILE_HEIGHT }}
    >
      <HorsePhoto horse={horse} circle={PICKER_CIRCLE} />
      <View
        className="absolute inset-x-0 bottom-0 justify-center bg-surface px-compact"
        style={{ minHeight: NAME_BAR }}
      >
        <Text numberOfLines={2} className="py-xs text-label font-semibold text-foreground">
          {horse.name}
        </Text>
      </View>
      {on ? (
        <View className="absolute end-0 top-0 m-sm h-lg w-lg items-center justify-center rounded-full bg-primary">
          <Text className="text-caption font-bold text-on-primary">✓</Text>
        </View>
      ) : null}
    </Pressable>
  );
}
