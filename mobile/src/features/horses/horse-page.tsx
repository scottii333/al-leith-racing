import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { arrowBack } from '@/components/ui/arrow-icons';
import { pullDownControl, PullDownNote } from '@/components/ui/pull-down';
import { ScrollHeader, useScrollHeaderHeight } from '@/components/ui/scroll-header';
import { DISPLAY_MAX_SCALE, palette, size, spacing, withAlpha } from '@/constants/theme';
import { useBack } from '@/hooks/use-back';
import { useCoverPassed } from '@/hooks/use-cover-passed';
import type { PullDown } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useTheme } from '@/hooks/use-theme';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { horsePhoto, type StableHorse } from '@/lib/data/stable-horses';
import { wordLines } from '@/lib/word-lines';

import { HorseWinsRecord } from '@/features/horse-wins/horse-wins-record';

import { trainerNames } from './horse-facts';
import { HorseActions } from './horse-actions';
import { HorseOverview, HorseRecordPanel } from './horse-panels';
import { HorsePhoto } from './horse-photo';

type Panel = 'overview' | 'record';
const scrim = palette.dark['hero-scrim'];
// The no-photo hero as the canvas draws it: a 152 circle with a 120 logo, 80 under the Back button.
const CIRCLE = 152;
const LOGO = 120;
const CIRCLE_TOP = 88;

type HorsePageProps = {
  horse: StableHorse;
  pull?: PullDown;
  /** True for the trainer who added the horse: only they get the "…" with Edit and Remove. */
  own?: boolean;
};

/** One horse: a tall photo (or the logo) with its name, then Overview or Record. */
export function HorsePage({ horse, pull, own = false }: HorsePageProps) {
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const { paddingLeft, paddingRight } = useSafePadding({
    side: isTablet ? spacing.xl : spacing.md,
  });
  const [panel, setPanel] = useState<Panel>('overview');
  const heroHeight = isTablet ? size.heroCardTablet + size.thumbLarge : size.heroCard + spacing.xl;
  const { passed, onScroll } = useCoverPassed(heroHeight, useScrollHeaderHeight());
  const onPhoto = horsePhoto(horse) !== undefined;

  return (
    <View className="flex-1 bg-background">
      <Animated.ScrollView
        refreshControl={pullDownControl(pull)}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: insets.bottom + size.tabBar + spacing.xl }}
      >
        <HorseHero horse={horse} height={heroHeight} />
        <View
          className="gap-md self-center pt-md tablet:max-w-form"
          style={{ paddingLeft, paddingRight, width: '100%' }}
        >
          <PullDownNote pull={pull} />
          <PanelSwitch value={panel} onChange={setPanel} />
          {panel === 'overview' ? (
            <HorseOverview horse={horse} />
          ) : (
            <Record horse={horse} own={own} />
          )}
        </View>
      </Animated.ScrollView>
      <BackButton passed={passed} title={horse.name} onPhoto={onPhoto} />
      {own && horse.id ? (
        <HorseActions horse={horse} id={horse.id} onPhoto={onPhoto && !passed} />
      ) : null}
    </View>
  );
}

/** A horse from our server shows its own wins; a listed horse of the stable keeps the wins list's. */
function Record({ horse, own }: { horse: StableHorse; own: boolean }) {
  if (horse.id === undefined) return <HorseRecordPanel horse={horse} />;
  return <HorseWinsRecord horseId={horse.id} horseKey={horse.key} own={own} />;
}

/** The photo fades into the page at the bottom, where the name sits, and darkens at the top for Back. */
function HorseHero({ horse, height }: { horse: StableHorse; height: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });
  const fade = `linear-gradient(to bottom, ${withAlpha(scrim, 0.45)} 0%, ${withAlpha(scrim, 0)} 22%, ${withAlpha(theme.background, 0)} 40%, ${theme.background} 90%)`;
  const trainer = trainerNames(horse, (key) => t(`team.members.${key}.name`));

  return (
    <View style={{ height }} className="bg-tint">
      <HorsePhoto
        horse={horse}
        logoSize={LOGO}
        swirl={{ circle: CIRCLE, top: insets.top + CIRCLE_TOP }}
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { experimental_backgroundImage: fade }]}
      />
      <View
        className="flex-1 justify-end gap-xs self-center tablet:max-w-form"
        style={{ paddingLeft, paddingRight, width: '100%' }}
      >
        <Text className="text-eyebrow uppercase tracking-widest text-muted">
          {t('horses.trainer', { names: trainer })}
        </Text>
        {/* One line per word at most, so a long name shrinks instead of breaking in the middle. */}
        <Text
          accessibilityRole="header"
          numberOfLines={wordLines(horse.name)}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          maxFontSizeMultiplier={DISPLAY_MAX_SCALE}
          className="font-display text-display text-foreground"
        >
          {horse.name}
        </Text>
      </View>
    </View>
  );
}

/** Overview or Record, as two buttons in one pill. */
function PanelSwitch({ value, onChange }: { value: Panel; onChange: (panel: Panel) => void }) {
  const { t } = useTranslation();
  const panels: Panel[] = ['overview', 'record'];
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={t('horses.tabs.label')}
      className="flex-row rounded-full bg-tint p-xs"
    >
      {panels.map((panel) => {
        const on = panel === value;
        return (
          <Pressable
            key={panel}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(panel)}
            className={`min-h-touch flex-1 items-center justify-center rounded-full active:opacity-70 ${on ? 'bg-surface' : ''}`}
          >
            <Text className={`text-label ${on ? 'text-foreground' : 'text-muted'}`}>
              {t(`horses.tabs.${panel}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type BackButtonProps = { passed: boolean; title: string; onPhoto: boolean };

/** Back, over the photo and then in the bar that appears once the photo has scrolled away. */
function BackButton({ passed, title, onPhoto }: BackButtonProps) {
  const { t } = useTranslation();
  // The group is named: a plain /members/horses would open the Horses list inside the Updates tab.
  const back = useBack('/members/(horses)/horses');
  return (
    <ScrollHeader
      passed={passed}
      title={title}
      onPhoto={onPhoto}
      start={{ label: t('horses.back'), icon: arrowBack(), onPress: back }}
    />
  );
}
