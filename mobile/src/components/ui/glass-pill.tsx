import { GlassView } from 'expo-glass-effect';
import { SymbolView } from 'expo-symbols';
import { Pressable, Text, View } from 'react-native';

import type { IconName } from '@/components/ui/arrow-icons';
import { palette, radius } from '@/constants/theme';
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
};

/**
 * Colours for the words and icon. On a photo the glass version is white and the solid version
 * is a white pill with dark blue words. On a plain page both use the theme's colours.
 */
function pillLook(glass: boolean, onPhoto: boolean, foreground: string) {
  if (!onPhoto) {
    return {
      color: foreground,
      textClass: 'text-foreground',
      solidClass: 'border border-border bg-background',
    };
  }
  if (glass)
    return { color: palette.dark['hero-text'], textClass: 'text-hero-text', solidClass: '' };
  return {
    color: palette.dark['hero-button-text'],
    textClass: 'text-hero-button-text',
    solidClass: 'bg-hero-button',
  };
}

/**
 * A pill-shaped button. On iPhones with iOS 26 or newer it is real Liquid Glass. Elsewhere
 * (Android, older iPhones, or "Reduce Transparency" on) it is a solid pill.
 */
export function GlassPill({
  label,
  onPress,
  title,
  icon,
  onPhoto = false,
  large = false,
}: GlassPillProps) {
  const glass = useLiquidGlass();
  const theme = useTheme();

  const look = pillLook(glass, onPhoto, theme.foreground);

  const content = (
    <View
      className={`${large ? 'min-h-control px-lg' : title ? 'min-h-touch px-md' : 'min-h-touch'} min-w-touch flex-row items-center justify-center gap-sm`}
    >
      {title ? <Text className={`text-button ${look.textClass}`}>{title}</Text> : null}
      {icon ? <SymbolView name={icon} size={20} weight="semibold" tintColor={look.color} /> : null}
    </View>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={`active:opacity-70 ${large ? 'w-full' : ''}`}
    >
      {glass ? (
        <GlassView
          isInteractive
          glassEffectStyle="regular"
          colorScheme={onPhoto ? 'dark' : 'auto'}
          style={{ borderRadius: radius.full }}
        >
          {content}
        </GlassView>
      ) : (
        <View className={`rounded-full ${look.solidClass}`}>{content}</View>
      )}
    </Pressable>
  );
}
