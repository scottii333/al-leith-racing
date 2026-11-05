import type { ImageSource } from 'expo-image';

import type { MessageKey } from '@/i18n';

export type HeroSlide = {
  key: 'racing' | 'trainer' | 'champion';
  /** Used when the screen is taller than wide. */
  portrait: ImageSource;
  /** Used when the screen is wider than tall, such as a tablet turned sideways. */
  landscape: ImageSource;
  eyebrow: MessageKey;
  title: MessageKey;
  description: MessageKey;
  /** What a screen reader says about the photo. */
  alt: MessageKey;
};

/**
 * The same three photos and words as the website's front page, in the same order.
 * The photos are copies of the website's, made smaller for phones (see src/assets/hero).
 * Image paths must be written out here: the `@/` shortcut does not work inside `require`.
 */
export const heroSlides: HeroSlide[] = [
  {
    key: 'racing',
    portrait: require('../../assets/hero/racing-portrait.jpg'),
    landscape: require('../../assets/hero/racing-landscape.jpg'),
    eyebrow: 'welcome.slides.racing.eyebrow',
    title: 'welcome.slides.racing.title',
    description: 'welcome.slides.racing.description',
    alt: 'welcome.slides.racing.alt',
  },
  {
    key: 'trainer',
    portrait: require('../../assets/hero/trainer-portrait.jpg'),
    landscape: require('../../assets/hero/trainer-landscape.jpg'),
    eyebrow: 'welcome.slides.trainer.eyebrow',
    title: 'welcome.slides.trainer.title',
    description: 'welcome.slides.trainer.description',
    alt: 'welcome.slides.trainer.alt',
  },
  {
    key: 'champion',
    portrait: require('../../assets/hero/champion-portrait.jpg'),
    landscape: require('../../assets/hero/champion-landscape.jpg'),
    eyebrow: 'welcome.slides.champion.eyebrow',
    title: 'welcome.slides.champion.title',
    description: 'welcome.slides.champion.description',
    alt: 'welcome.slides.champion.alt',
  },
];
