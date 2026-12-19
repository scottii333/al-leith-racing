import { GlassView } from 'expo-glass-effect';
import { Pressable, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { palette, radius, withAlpha } from '@/constants/theme';
import { useLiquidGlass } from '@/hooks/use-liquid-glass';
import { useTheme } from '@/hooks/use-theme';

type GlassPillProps = {
  /** What a screen reader says. Required because some pills have only an icon. */
  label: string;
  onPress: () => void;
  /** Words on the pill. Leave out for an icon-only pill. */
  title?: string;
  icon?: IconName;
  /** True when the pill sits on a photo (white words), false on a plain page (theme colours). */
  onPhoto?: boolean;
  /** Taller and stretched across the whole width, for the one main action of a screen. */
  large?: boolean;
  /** With `onPhoto` on a navy cover: an icon-only button is a see-through navy circle, not a white one, when not glass. */
  scrim?: boolean;
  /** For screen tests. */
  testID?: string;
};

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

type LookOptions = { glass: boolean; onPhoto: boolean; scrim: boolean; iconOnly: boolean };

const WHITE_ON_GLASS = {
  color: palette.dark['hero-text'],
  textClass: 'text-hero-text',
  solidClass: '',
  solidStyle: undefined,
};

/**
 * Colours for the words and icon: on a photo, white glass or a white pill with dark blue words. On
 * a plain page both use the theme's colours.
 */
function pillLook(options: LookOptions, foreground: string) {
  const { glass, onPhoto, scrim, iconOnly } = options;
  if (!onPhoto) {
    return {
      color: foreground,
      textClass: 'text-foreground',
      solidClass: iconOnly ? 'bg-surface' : 'border border-border bg-background',
      solidStyle: iconOnly ? ICON_SHADOW : undefined,
    };
  }
  if (glass) return WHITE_ON_GLASS;
  if (scrim && iconOnly) return { ...WHITE_ON_GLASS, solidStyle: SCRIM_CIRCLE };
  return {
    color: palette.dark['hero-button-text'],
    textClass: 'text-hero-button-text',
    solidClass: 'bg-hero-button',
    solidStyle: undefined,
  };
}

function sizeClass(large: boolean, titled: boolean) {
  if (large) return 'min-h-control px-lg';
  return titled ? 'min-h-touch px-md' : 'min-h-touch';
}

type PillFaceProps = Pick<GlassPillProps, 'title' | 'icon' | 'onPhoto' | 'large' | 'scrim'> & {
  /** False inside a native menu, whose own press look replaces the glass's. */
  interactive?: boolean;
};

/** The pill's look without a press, so a native menu can wrap it and own the tap. */
export function GlassPillFace({
  title,
  icon,
  onPhoto = false,
  large = false,
  scrim = false,
  interactive = true,
}: PillFaceProps) {
  const glass = useLiquidGlass();
  const theme = useTheme();
  const look = pillLook({ glass, onPhoto, scrim, iconOnly: !title && !large }, theme.foreground);

  const content = (
    <View
      className={`${sizeClass(large, !!title)} min-w-touch flex-row items-center justify-center gap-sm`}
    >
      {title ? <Text className={`text-button ${look.textClass}`}>{title}</Text> : null}
      {icon ? <Icon name={icon} size={20} color={look.color} /> : null}
    </View>
  );

  if (!glass) {
    return (
      <View className={`rounded-full ${look.solidClass}`} style={look.solidStyle}>
        {content}
      </View>
    );
  }
  return (
    <GlassView
      isInteractive={interactive}
      glassEffectStyle="regular"
      colorScheme={onPhoto ? 'dark' : 'auto'}
      style={{ borderRadius: radius.full }}
    >
      {content}
    </GlassView>
  );
}

/**
 * A pill-shaped button: real Liquid Glass on iOS 26 or newer. Elsewhere (Android, older iPhones, or
 * "Reduce Transparency" on) it is a solid pill.
 */
export function GlassPill({ label, onPress, large = false, testID, ...face }: GlassPillProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={`active:opacity-70 ${large ? 'w-full' : ''}`}
    >
      <GlassPillFace large={large} {...face} />
    </Pressable>
  );
}
