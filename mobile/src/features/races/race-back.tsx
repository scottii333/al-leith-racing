import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { arrowBack } from '@/components/ui/arrow-icons';
import { GlassPill } from '@/components/ui/glass-pill';
import { spacing } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTranslation } from '@/i18n';

/** The Races list, named with its tab, so Back from a race opened by a link lands in Races, not Updates. */
export const RACES_TAB = '/members/(races)/races';

/** Back, floating at the top of a race page. */
export function RaceBack() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { paddingLeft } = useSafePadding({ side: spacing.md });
  const back = useBack(RACES_TAB);
  return (
    <View
      className="absolute start-0"
      style={{ top: insets.top + spacing.sm, paddingStart: paddingLeft }}
    >
      <GlassPill label={t('race.back')} icon={arrowBack()} onPress={back} />
    </View>
  );
}
