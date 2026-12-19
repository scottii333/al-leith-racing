import { palette, withAlpha } from '@/constants/theme';

// An icon-only button off a photo is a white circle with a soft shadow, as on the canvas. Android
// draws a shadow from elevation only.
const ICON_SHADOW = {
  shadowColor: palette.light['hero-ink'],
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.1,
  shadowRadius: 2,
  elevation: 1,
};

// On a navy cover (a profile) an icon-only button is a see-through navy circle with a pale edge, as on
// the canvas. The canvas also blurs what is behind it; that needs a blur library we do not ship.
const SCRIM_CIRCLE = {
  backgroundColor: withAlpha(palette.light['hero-ink'], 0.38),
  borderWidth: 1,
  borderColor: withAlpha(palette.light['hero-button'], 0.18),
};

export type LookOptions = {
  glass: boolean;
  onPhoto: boolean;
  scrim?: boolean;
  chip?: boolean;
  iconOnly: boolean;
};

const WHITE_ON_GLASS = {
  color: palette.dark['hero-text'],
  textClass: 'text-hero-text',
  solidClass: '',
  solidStyle: undefined,
};

const DARK_ON_CHIP = {
  color: palette.dark['hero-button-text'],
  textClass: 'text-hero-button-text',
  solidClass: 'bg-hero-button',
};

/**
 * Colours for the words and icon: on a photo, white glass or a white pill with dark blue words. On
 * a plain page both use the theme's colours.
 */
function pillLook(options: LookOptions, foreground: string) {
  const { glass, onPhoto, scrim, chip, iconOnly } = options;
  if (!onPhoto) {
    return {
      color: foreground,
      textClass: 'text-foreground',
      solidClass: iconOnly ? 'bg-surface' : 'border border-border bg-background',
      solidStyle: iconOnly ? ICON_SHADOW : undefined,
    };
  }
  if (chip && iconOnly) return { ...DARK_ON_CHIP, solidStyle: ICON_SHADOW };
  if (glass) return WHITE_ON_GLASS;
  if (scrim && iconOnly) return { ...WHITE_ON_GLASS, solidStyle: SCRIM_CIRCLE };
  return {
    color: palette.dark['hero-button-text'],
    textClass: 'text-hero-button-text',
    solidClass: 'bg-hero-button',
    solidStyle: undefined,
  };
}

type FaceOptions = Omit<LookOptions, 'glass'>;

/** Whether to draw glass (a chip never is, so it shows on any cover) and the colours that go with it. */
export function faceLook(glassAvailable: boolean, options: FaceOptions, foreground: string) {
  const glass = glassAvailable && !(options.chip && options.onPhoto && options.iconOnly);
  return { glass, ...pillLook({ ...options, glass }, foreground) };
}
