import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { arrowBack } from '@/components/ui/arrow-icons';
import { GlassChip } from '@/components/ui/glass-chip';
import { GlassPill } from '@/components/ui/glass-pill';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { palette, size, spacing, withAlpha } from '@/constants/theme';
import { FactsGrid } from '@/features/win-report/facts-grid';
import { reportFacts } from '@/features/win-report/report-facts';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useShareWin } from '@/hooks/use-share-win';
import { useTranslation } from '@/i18n';
import { getWin, type Win } from '@/lib/data/wins';

const scrim = palette.dark['hero-scrim'];
// The photo fades to dark at the top (for the buttons) and the bottom (for the title).
const FADE = `linear-gradient(to bottom, ${withAlpha(scrim, 0.45)} 0%, ${withAlpha(scrim, 0)} 28%, ${withAlpha(scrim, 0)} 50%, ${withAlpha(scrim, 0.88)} 100%)`;

function ReportButtons({ win }: { win: Win }) {
  const { t } = useTranslation();
  const router = useRouter();
  const shareWin = useShareWin();
  const padding = useSafePadding({ top: spacing.sm, side: spacing.md });
  // Opened from a link with nothing behind it, Back goes to Home instead of closing the app.
  const back = () => (router.canGoBack() ? router.back() : router.replace('/home'));

  return (
    <View
      className="absolute inset-x-0 top-0 flex-row justify-between"
      style={{ ...padding, paddingBottom: 0 }}
    >
      <GlassPill label={t('report.back')} icon={arrowBack()} onPhoto onPress={back} />
      <GlassPill
        label={t('report.share')}
        icon={{ ios: 'square.and.arrow.up', android: 'share' }}
        onPhoto
        onPress={() => shareWin(win)}
      />
    </View>
  );
}

function ReportHero({ win, height }: { win: Win; height: number }) {
  const { t, tIfPresent } = useTranslation();
  const newsAlt = win.newsPhoto ? tIfPresent(`wins.${win.key}.newsAlt`) : undefined;
  const headline = t('home.headline', { horse: win.horse, venue: t(`wins.${win.key}.venue`) });

  return (
    <View style={{ height }} className="bg-tint">
      <Image
        source={win.newsPhoto ?? win.photo}
        alt={newsAlt ?? t(`wins.${win.key}.alt`)}
        contentFit="cover"
        contentPosition={win.newsPhoto ? 'center' : (win.focus ?? 'center')}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { experimental_backgroundImage: FADE }]}
      />
      <View className="flex-1 justify-end gap-sm p-edge">
        {win.grade ? (
          <GlassChip
            label={t(`report.grades.${win.grade}`)}
            tone={win.grade === 'G1' ? 'gold' : 'glass'}
          />
        ) : null}
        <Text accessibilityRole="header" className="font-display text-hero text-hero-text">
          {headline}
        </Text>
        <Text className="text-caption text-hero-text">{t(`wins.${win.key}.race`)}</Text>
      </View>
    </View>
  );
}

/** A race report: the big photo, the facts we hold and the website's short account of the race. */
export function WinReport({ winKey }: { winKey: string | undefined }) {
  const { t, language, tIfPresent } = useTranslation();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });
  const win = getWin(winKey);
  if (!win) return <ScreenPlaceholder title={t('home.title')} message={t('report.notFound')} />;
  const detail = tIfPresent(`wins.${win.key}.detail`);

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
      >
        <ReportHero
          win={win}
          height={isTablet ? size.heroCardTablet + spacing.xxl : size.heroCard}
        />
        <View className="gap-lg pt-lg" style={{ paddingLeft, paddingRight }}>
          <FactsGrid facts={reportFacts(win, language)} />
          {detail ? <Text className="text-body text-foreground">{detail}</Text> : null}
        </View>
      </ScrollView>
      <ReportButtons win={win} />
    </View>
  );
}
