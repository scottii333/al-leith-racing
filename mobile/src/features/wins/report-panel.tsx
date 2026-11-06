import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { GlassChip } from '@/components/ui/glass-chip';
import { GlassPill } from '@/components/ui/glass-pill';
import { radius, size } from '@/constants/theme';
import { FactsGrid } from '@/features/wins/facts-grid';
import { reportFacts } from '@/features/wins/report-facts';
import { useShareWin } from '@/hooks/use-share-win';
import { useTranslation } from '@/i18n';
import type { Win } from '@/lib/data/wins';

/** The race report as a side panel, for a sideways tablet: photo, headline, facts and the account. */
export function ReportPanel({ win }: { win: Win }) {
  const { t, language, tIfPresent } = useTranslation();
  const shareWin = useShareWin();
  const detail = tIfPresent(`wins.${win.key}.detail`);
  const headline = t('home.headline', { horse: win.horse, venue: t(`wins.${win.key}.venue`) });

  return (
    <View className="gap-lg">
      <View style={{ height: size.winPhoto, borderRadius: radius.xl, overflow: 'hidden' }}>
        <Image
          source={win.photo}
          alt={t(`wins.${win.key}.alt`)}
          contentFit="cover"
          contentPosition={win.focus ?? 'center'}
          style={{ flex: 1 }}
        />
        {win.grade ? (
          <View className="absolute start-compact top-compact">
            <GlassChip
              label={t(`report.grades.${win.grade}`)}
              tone={win.grade === 'G1' ? 'gold' : 'glass'}
            />
          </View>
        ) : null}
      </View>
      <View className="flex-row items-start gap-md">
        <View className="flex-1 gap-xs">
          <Text accessibilityRole="header" className="font-display text-section text-foreground">
            {headline}
          </Text>
          <Text className="text-caption text-muted">{t(`wins.${win.key}.race`)}</Text>
        </View>
        <GlassPill
          label={t('report.share')}
          icon={{ ios: 'square.and.arrow.up', android: 'share' }}
          onPress={() => shareWin(win)}
        />
      </View>
      <FactsGrid facts={reportFacts(win, language)} />
      {detail ? <Text className="text-body text-foreground">{detail}</Text> : null}
    </View>
  );
}
