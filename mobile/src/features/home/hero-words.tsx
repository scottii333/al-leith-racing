import { Text } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { Eyebrow } from '@/components/ui/eyebrow';
import type { HeroSlide } from '@/features/home/hero-slides';
import { useTranslation } from '@/i18n';

// The new words wait for the old ones to fade out, so the two never overlap.
const FADE_IN_MS = 600;
const FADE_OUT_MS = 300;

/** The small label, headline and sentence for one photo. They fade when the photo changes. */
export function HeroWords({ slide }: { slide: HeroSlide }) {
  const { t } = useTranslation();

  return (
    <Animated.View
      key={slide.key}
      entering={FadeIn.duration(FADE_IN_MS).delay(FADE_OUT_MS).reduceMotion(ReduceMotion.System)}
      exiting={FadeOut.duration(FADE_OUT_MS).reduceMotion(ReduceMotion.System)}
      className="gap-sm"
    >
      <Eyebrow className="text-label text-hero-text">{t(slide.eyebrow)}</Eyebrow>
      <Text className="text-display text-hero-text">{t(slide.title)}</Text>
      <Text className="text-body text-hero-text">{t(slide.description)}</Text>
    </Animated.View>
  );
}
