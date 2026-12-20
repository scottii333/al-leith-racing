import { GlassView } from 'expo-glass-effect';
import { Text, View } from 'react-native';

import { DISPLAY_MAX_SCALE, palette, radius, withAlpha } from '@/constants/theme';
import { useLiquidGlass } from '@/hooks/use-liquid-glass';

type GlassChipProps = {
  label: string;
  /** Gold marks a Group 1 win; glass is for every other label on a photo. */
  tone?: 'glass' | 'gold';
};

// The solid fallback behind a label on a photo (Android, older iPhones, Reduce Transparency).
const SOLID_ON_PHOTO = withAlpha(palette.dark['hero-scrim'], 0.6);

/** A small label that sits on a photo: Liquid Glass on new iPhones, solid elsewhere. */
export function GlassChip({ label, tone = 'glass' }: GlassChipProps) {
  const glass = useLiquidGlass();
  const text = (
    <Text
      numberOfLines={1}
      maxFontSizeMultiplier={DISPLAY_MAX_SCALE}
      className={`text-caption font-semibold ${tone === 'gold' ? 'text-on-gold' : 'text-hero-text'}`}
    >
      {label}
    </Text>
  );

  if (tone === 'gold') {
    return <View className="self-start rounded-full bg-gold px-compact py-xs">{text}</View>;
  }
  if (glass) {
    return (
      <GlassView
        glassEffectStyle="regular"
        colorScheme="dark"
        style={{ borderRadius: radius.full, alignSelf: 'flex-start' }}
      >
        <View className="px-compact py-xs">{text}</View>
      </GlassView>
    );
  }
  return (
    <View
      className="self-start rounded-full px-compact py-xs"
      style={{ backgroundColor: SOLID_ON_PHOTO }}
    >
      {text}
    </View>
  );
}
