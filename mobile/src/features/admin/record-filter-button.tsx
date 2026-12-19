import { Pressable, View } from 'react-native';

import { GlassPillFace } from '@/components/ui/glass-pill';
import { Icon } from '@/components/ui/icon';
import { size } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { isFiltered, type RecordFilter } from '@/lib/api/record-filter';

type RecordFilterButtonProps = { filter: RecordFilter; onPress: () => void };

const ICON = 20;

/** What a screen reader hears: a button named Filter, selected while a choice is on. */
export function filterButtonAccessibility(filter: RecordFilter, label: string) {
  return {
    accessibilityRole: 'button' as const,
    accessibilityLabel: label,
    accessibilityState: { selected: isFiltered(filter) },
  };
}

/** The round Filter button at the end of the record's header: white like Back, dark when a choice is on. */
export function RecordFilterButton({ filter, onPress }: RecordFilterButtonProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const on = isFiltered(filter);
  return (
    <Pressable
      testID="record-filter"
      {...filterButtonAccessibility(filter, t('adminRecord.filter.open'))}
      onPress={onPress}
      className="active:opacity-70"
    >
      {on ? (
        <View
          className="items-center justify-center rounded-full bg-primary"
          style={{ width: size.touch, height: size.touch }}
        >
          <Icon name="sliders" size={ICON} color={theme['on-primary']} />
        </View>
      ) : (
        <GlassPillFace icon="sliders" />
      )}
    </Pressable>
  );
}
