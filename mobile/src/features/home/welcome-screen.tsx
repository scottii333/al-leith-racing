import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { arrowForward } from '@/components/ui/arrow-icons';
import { GlassPill } from '@/components/ui/glass-pill';
import { spacing } from '@/constants/theme';
import { BrandMark } from '@/features/home/brand-mark';
import { FADE_OVER_PHOTO } from '@/features/home/photo-fade';
import { HeroWords } from '@/features/home/hero-words';
import { heroSlides } from '@/features/home/hero-slides';
import { HeroPhoto } from '@/features/home/hero-photo';
import { useSlideShow } from '@/features/home/slide-show';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useScreenReader } from '@/hooks/use-screen-reader';
import { useTranslation } from '@/i18n';

/**
 * The first screen after the app opens: full-screen photos that change by themselves,
 * a headline, and one button that goes into the app.
 */
export function WelcomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const padding = useSafePadding({ top: spacing.md, bottom: spacing.lg, side: spacing.lg });
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const screenReaderOn = useScreenReader();

  // The photos stay still for people who asked for less motion or use a screen reader.
  const index = useSlideShow(heroSlides.length, !reduceMotion && !screenReaderOn);
  const slide = heroSlides[index] ?? heroSlides[0];
  const landscape = width > height;

  if (!slide) return null;

  return (
    <View className="flex-1 overflow-hidden bg-hero-scrim">
      <StatusBar style="light" />
      {heroSlides.map((item, position) => (
        <HeroPhoto
          key={item.key}
          source={landscape ? item.landscape : item.portrait}
          alt={t(item.alt)}
          active={position === index}
          reduceMotion={reduceMotion}
        />
      ))}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { experimental_backgroundImage: FADE_OVER_PHOTO }]}
      />

      <View className="flex-1 justify-between" style={padding}>
        <View className="flex-row items-center gap-md">
          <BrandMark />
          <Text
            accessibilityRole="header"
            className="flex-1 text-caption uppercase tracking-widest text-hero-text"
          >
            {t('welcome.brandLine')}
          </Text>
        </View>

        <View className="w-full gap-lg tablet:max-w-form">
          <HeroWords slide={slide} />

          {/* Position dots. Decorative: the photos already have descriptions. */}
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="flex-row gap-sm"
          >
            {heroSlides.map((item, position) => (
              <View
                key={item.key}
                className={`h-xs rounded-full bg-hero-text ${
                  position === index ? 'w-lg opacity-100' : 'w-xs opacity-40'
                }`}
              />
            ))}
          </View>

          {/* Replace, not push, so Back from the app does not return to this screen. */}
          <GlassPill
            large
            onPhoto
            label={t('welcome.explore')}
            title={t('welcome.explore')}
            icon={arrowForward()}
            onPress={() => router.replace('/home')}
          />
        </View>
      </View>
    </View>
  );
}
