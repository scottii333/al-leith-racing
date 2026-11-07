import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { arrowBack } from '@/components/ui/arrow-icons';
import { FocusedStatusBar } from '@/components/ui/focused-status-bar';
import { GlassPill } from '@/components/ui/glass-pill';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { palette, size, spacing, withAlpha } from '@/constants/theme';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScheme, useTheme } from '@/hooks/use-theme';
import { useScreenSize } from '@/hooks/use-screen-size';
import { useTranslation } from '@/i18n';
import { getHorse, horsePhoto, type StableHorse } from '@/lib/data/stable-horses';

import { trainerNames } from './horse-facts';
import { HorseOverview, HorseRecordPanel } from './horse-panels';
import { HorsePhoto } from './horse-photo';

type Panel = 'overview' | 'record';
const scrim = palette.dark['hero-scrim'];

/** One horse: a tall photo (or the logo) with its name, then Overview or Record. */
export function HorseScreen({ horseKey }: { horseKey: string | undefined }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { isTablet } = useScreenSize();
  const scheme = useScheme();
  const { paddingLeft, paddingRight } = useSafePadding({
    side: isTablet ? spacing.xl : spacing.md,
  });
  const [panel, setPanel] = useState<Panel>('overview');
  const horse = getHorse(horseKey);
  if (!horse)
    return <ScreenPlaceholder title={t('members.tabs.horses')} message={t('horses.notFound')} />;
  const onPhoto = horsePhoto(horse) !== undefined;

  return (
    <View className="flex-1 bg-background">
      <FocusedStatusBar style={onPhoto || scheme === 'dark' ? 'light' : 'dark'} />
      <ScrollView
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingBottom: insets.bottom + size.tabBar + spacing.xl }}
      >
        <HorseHero
          horse={horse}
          height={isTablet ? size.heroCardTablet + size.thumbLarge : size.heroCard + spacing.xl}
        />
        <View
          className="gap-md self-center pt-md tablet:max-w-form"
          style={{ paddingLeft, paddingRight, width: '100%' }}
        >
          <PanelSwitch value={panel} onChange={setPanel} />
          {panel === 'overview' ? (
            <HorseOverview horse={horse} />
          ) : (
            <HorseRecordPanel horse={horse} />
          )}
        </View>
      </ScrollView>
      <BackButton onPhoto={onPhoto} />
    </View>
  );
}

/** The photo fades into the page at the bottom, where the name sits, and darkens at the top for Back. */
function HorseHero({ horse, height }: { horse: StableHorse; height: number }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });
  const fade = `linear-gradient(to bottom, ${withAlpha(scrim, 0.45)} 0%, ${withAlpha(scrim, 0)} 22%, ${withAlpha(theme.background, 0)} 55%, ${theme.background} 100%)`;
  const trainer = trainerNames(horse.trainers, (key) => t(`team.members.${key}.name`));

  return (
    <View style={{ height }} className="bg-tint">
      <HorsePhoto horse={horse} logoSize={size.thumbLarge + spacing.lg} />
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
        <Text accessibilityRole="header" className="font-display text-display text-foreground">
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
            className={`min-h-touch flex-1 items-center justify-center rounded-full ${on ? 'bg-surface' : ''}`}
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

function BackButton({ onPhoto }: { onPhoto: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const padding = useSafePadding({ top: spacing.sm, side: spacing.md });
  const back = () => (router.canGoBack() ? router.back() : router.replace('/members/horses'));
  return (
    <View
      className="absolute start-0 top-0"
      style={{ paddingTop: padding.paddingTop, paddingStart: padding.paddingLeft }}
    >
      <GlassPill label={t('horses.back')} icon={arrowBack()} onPhoto={onPhoto} onPress={back} />
    </View>
  );
}
