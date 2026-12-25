import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { arrowBack } from '@/components/ui/arrow-icons';
import { Icon } from '@/components/ui/icon';
import { palette, spacing } from '@/constants/theme';
import { backOnce, useBack } from '@/hooks/use-back';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

/** The Races list, named with its tab, so Back from a race opened by a link lands in Races, not Updates. */
const RACES_TAB = '/members/(races)/races';

const ARROW = 18;
// The canvas pill's soft shadow (Android draws it from elevation).
const SHADOW = {
  shadowColor: palette.light['hero-ink'],
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.1,
  shadowRadius: 4,
  elevation: 1,
};

/** Back, floating at the top of a race page: a white pill with the arrow, then the word, as the canvas draws it. */
export function RaceBack() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { paddingLeft } = useSafePadding({ side: spacing.md });
  const back = useBack(RACES_TAB);
  return (
    <View
      className="absolute start-0"
      style={{ top: insets.top + spacing.sm, paddingStart: paddingLeft }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('race.back')}
        onPress={backOnce(back)}
        className="min-h-touch flex-row items-center gap-xs rounded-full bg-surface pe-md ps-compact active:opacity-70"
        style={SHADOW}
      >
        <Icon name={arrowBack()} size={ARROW} color={theme.foreground} />
        <Text className="text-label text-foreground">{t('race.back')}</Text>
      </Pressable>
    </View>
  );
}
