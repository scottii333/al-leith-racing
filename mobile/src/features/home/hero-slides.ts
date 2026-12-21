import type { ImageSource } from 'expo-image';

import type { MessageKey } from '@/i18n';

export type HeroSlide = {
  key: 'racing' | 'trainer' | 'champion';
  portrait: ImageSource;
  eyebrow: MessageKey;
  title: MessageKey;
  /** What a screen reader says about the photo. */
  alt: MessageKey;
};

/**
 * The website's front-page photos and headlines in the same order, with smaller copies of the photos
 * for phones (src/assets/hero). Paths are written out because the `@/` shortcut does not work
 * inside `require`.
 */
export const heroSlides: HeroSlide[] = [
  {
    key: 'racing',
    portrait: require('../../assets/hero/racing-portrait.jpg'),
    eyebrow: 'welcome.slides.racing.eyebrow',
    title: 'welcome.slides.racing.title',
    alt: 'welcome.slides.racing.alt',
  },
  {
    key: 'trainer',
    portrait: require('../../assets/hero/trainer-portrait.jpg'),
    eyebrow: 'welcome.slides.trainer.eyebrow',
    title: 'welcome.slides.trainer.title',
    alt: 'welcome.slides.trainer.alt',
  },
  {
    key: 'champion',
    portrait: require('../../assets/hero/champion-portrait.jpg'),
    eyebrow: 'welcome.slides.champion.eyebrow',
    title: 'welcome.slides.champion.title',
    alt: 'welcome.slides.champion.alt',
  },
];
