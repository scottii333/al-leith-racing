import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { arrowBack } from '@/components/ui/arrow-icons';
import { GlassChip } from '@/components/ui/glass-chip';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { ScrollHeader, useScrollHeaderHeight } from '@/components/ui/scroll-header';
import { SwirlCover } from '@/components/ui/swirl-cover';
import { DISPLAY_MAX_SCALE, palette, size, spacing, withAlpha } from '@/constants/theme';
import type { PublicWin } from '@/features/public-content/public-views';
import { findWin } from '@/features/public-content/select-public';
import { usePublicContent } from '@/features/public-content/use-public-content';
import { FactsGrid } from '@/features/wins/facts-grid';
import { reportFacts } from '@/features/wins/report-facts';
import { backOnce, useBack } from '@/hooks/use-back';
import { useCoverPassed } from '@/hooks/use-cover-passed';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useShareWin } from '@/features/public-content/use-share-win';
import { useTranslation } from '@/i18n';
import { useContent } from '@/lib/content/use-content';
import { useSession } from '@/lib/session';
import { wordLines } from '@/lib/word-lines';

const scrim = palette.dark['hero-scrim'];
// The photo fades to dark at the top (for the buttons) and the bottom (for the title).
const FADE = `linear-gradient(to bottom, ${withAlpha(scrim, 0.45)} 0%, ${withAlpha(scrim, 0)} 28%, ${withAlpha(scrim, 0)} 50%, ${withAlpha(scrim, 0.88)} 100%)`;

/** Back and Share, over the photo and then in the bar that appears once the photo has scrolled away. */
function ReportButtons({ win, passed }: { win: PublicWin; passed: boolean }) {
  const { t } = useTranslation();
  const shareWin = useShareWin();
  // Opened from a link with nothing behind it, Back goes to the person's Home, not to Welcome.
  const back = useBack(useSession() ? '/members/home' : '/home');

  return (
    <ScrollHeader
      passed={passed}
      title={win.horse}
      start={{ label: t('report.back'), icon: arrowBack(), onPress: backOnce(back) }}
      end={{
        label: t('report.share'),
        icon: 'share' as const,
        onPress: () => shareWin(win),
      }}
    />
  );
}

function ReportHero({ win, height }: { win: PublicWin; height: number }) {
  const { t } = useTranslation();
  const headline = t('home.headline', { horse: win.horse, venue: win.venue });
  const photo = win.newsPhoto ?? win.photo;

  return (
    <View style={{ height }} className="bg-tint">
      {photo ? (
        <Image
          source={photo}
          alt={win.newsAlt ?? win.alt}
          contentFit="cover"
          contentPosition={win.newsPhoto ? 'center' : (win.focus ?? 'center')}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <SwirlCover />
      )}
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
        <Text
          accessibilityRole="header"
          numberOfLines={wordLines(headline)}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          maxFontSizeMultiplier={DISPLAY_MAX_SCALE}
          className="font-display text-hero text-hero-text"
        >
          {headline}
        </Text>
        <Text className="text-caption text-hero-text">{win.race}</Text>
      </View>
    </View>
  );
}

/** A race report: the big photo, the facts we hold and a short note with what the facts cannot say. */
export function WinReport({ winKey }: { winKey: string | undefined }) {
  const { t, language } = useTranslation();
  const insets = useSafeAreaInsets();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });
  const heroHeight = size.heroCard;
  const { passed, onScroll } = useCoverPassed(heroHeight, useScrollHeaderHeight());
  const { wins } = usePublicContent();
  const win = findWin(wins, winKey);
  // A win just added may still be on its way, such as after its push was tapped.
  const { asking } = useContent();
  const signedIn = useSession() !== undefined;
  if (!win)
    return (
      <ScreenPlaceholder
        title={t('home.title')}
        message={asking ? t('loadProblem.refreshing') : t('report.notFound')}
        back={{ label: t('report.back'), fallback: signedIn ? '/members/home' : '/home' }}
      />
    );

  return (
    <View className="flex-1 bg-background">
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}
      >
        <ReportHero win={win} height={heroHeight} />
        <View className="gap-lg pt-lg" style={{ paddingLeft, paddingRight }}>
          <FactsGrid facts={reportFacts(win, language)} />
          {win.detail ? <Text className="text-body text-foreground">{win.detail}</Text> : null}
        </View>
      </Animated.ScrollView>
      <ReportButtons win={win} passed={passed} />
    </View>
  );
}
