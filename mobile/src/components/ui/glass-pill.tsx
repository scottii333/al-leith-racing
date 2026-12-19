import { GlassView } from 'expo-glass-effect';
import { Pressable, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { faceLook } from '@/components/ui/glass-pill-look';
import { radius } from '@/constants/theme';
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
  /** With `onPhoto`: an icon-only button is the canvas's white circle with a dark icon, never glass, so it shows on any cover. */
  chip?: boolean;
  /** For screen tests. */
  testID?: string;
};

function sizeClass(large: boolean, titled: boolean) {
  if (large) return 'min-h-control px-lg';
  return titled ? 'min-h-touch px-md' : 'min-h-touch';
}

type PillFaceProps = Pick<
  GlassPillProps,
  'title' | 'icon' | 'onPhoto' | 'large' | 'scrim' | 'chip'
> & {
  /** False inside a native menu, whose own press look replaces the glass's. */
  interactive?: boolean;
};

/** The pill's look without a press, so a native menu can wrap it and own the tap. */
export function GlassPillFace({
  title,
  icon,
  onPhoto = false,
  large = false,
  scrim,
  chip,
  interactive = true,
}: PillFaceProps) {
  const theme = useTheme();
  const { glass, ...look } = faceLook(
    useLiquidGlass(),
    { onPhoto, scrim, chip, iconOnly: !title && !large },
    theme.foreground,
  );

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
