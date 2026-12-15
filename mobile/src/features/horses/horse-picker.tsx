import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { inputText, size, spacing } from '@/constants/theme';
import { pluralForm } from '@/features/races/race-text';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import type { StableHorse } from '@/lib/data/stable-horses';

import { HorsePhoto } from './horse-photo';

type HorsePickerProps = {
  horses: readonly StableHorse[];
  /** The horse chosen before, ticked when the page opens. */
  value?: string;
  onPick: (key: string) => void;
  onClose: () => void;
};

/**
 * Our own page for choosing one of your horses, with photos, search and "Use …" to confirm
 * (approved in the 2026-11-09 preview). It opens inside the form's sheet, because a second sheet on
 * top does not open reliably.
 */
export function HorsePicker({ horses, value, onPick, onClose }: HorsePickerProps) {
  const { t, language } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState(value);
  const shown = useMemo(() => {
    const words = query.trim().toLowerCase();
    return words ? horses.filter((horse) => horse.name.toLowerCase().includes(words)) : horses;
  }, [horses, query]);
  const chosen = horses.find((horse) => horse.key === picked);

  return (
    <View className="flex-1 gap-md bg-background px-md pt-md">
      <View className="flex-row items-start gap-sm">
        <View className="flex-1 gap-xs">
          <Text accessibilityRole="header" className="font-display text-title text-foreground">
            {t('horsePicker.title')}
          </Text>
          <Text className="text-caption text-muted">
            {t(`horses.count.${pluralForm(horses.length, language)}`, {
              count: String(horses.length),
            })}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          className="min-h-touch justify-center px-sm active:opacity-70"
        >
          <Text className="text-label text-primary">{t('horsePicker.back')}</Text>
        </Pressable>
      </View>
      <TextInput
        accessibilityLabel={t('horsePicker.search')}
        placeholder={t('horsePicker.search')}
        placeholderTextColor={theme.muted}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        className="min-h-control rounded-full border border-border bg-surface px-lg py-sm text-foreground"
        style={inputText}
      />
      <FlatList
        data={shown}
        numColumns={2}
        keyExtractor={(horse) => horse.key}
        keyboardShouldPersistTaps="handled"
        columnWrapperClassName="gap-sm"
        contentContainerClassName="gap-sm pb-md"
        renderItem={({ item }) => (
          <HorseTile horse={item} on={item.key === picked} onPress={() => setPicked(item.key)} />
        )}
        ListEmptyComponent={
          <Text className="text-body text-muted">
            {t(horses.length > 0 ? 'horsePicker.none' : 'horses.empty')}
          </Text>
        }
      />
      <View style={{ paddingBottom: insets.bottom + spacing.sm }}>
        <Button
          title={chosen ? t('horsePicker.use', { horse: chosen.name }) : t('horsePicker.title')}
          disabled={!chosen}
          onPress={() => {
            if (chosen) onPick(chosen.key);
          }}
        />
      </View>
    </View>
  );
}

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
      accessibilityRole="radio"
      accessibilityLabel={horse.name}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      className={`active:opacity-80 flex-1 overflow-hidden rounded-card bg-surface ${on ? 'border-2 border-primary' : 'border border-hairline'}`}
    >
      <View style={{ height: size.thumbLarge + spacing.lg }}>
        <HorsePhoto horse={horse} logoSize={size.avatar} />
        {on ? (
          <View className="absolute end-0 top-0 m-sm h-lg w-lg items-center justify-center rounded-full bg-primary">
            <Text className="text-caption font-bold text-on-primary">✓</Text>
          </View>
        ) : null}
      </View>
      <Text numberOfLines={2} className="p-sm text-label font-semibold text-foreground">
        {horse.name}
      </Text>
    </Pressable>
  );
}
