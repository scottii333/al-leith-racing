import { GlassView } from 'expo-glass-effect';
import { View } from 'react-native';

import { Logo } from '@/components/ui/logo';
import { radius, size } from '@/constants/theme';
import { useLiquidGlass } from '@/hooks/use-liquid-glass';
import { useTranslation } from '@/i18n';

/**
 * The stable's logo on a light tile. The logo has black parts, so it needs a light
 * background to be seen over a photo. The tile is Liquid Glass where the phone has it,
 * and a solid cream tile elsewhere, like the website.
 */
export function BrandMark() {
  const { t } = useTranslation();
  const glass = useLiquidGlass();

  const logo = (
    <View className="h-xxl w-xxl items-center justify-center p-xs">
      <Logo size={size.control - 8} alt={t('welcome.logoAlt')} />
    </View>
  );

  if (!glass) return <View className="rounded-md bg-hero-logo-tile">{logo}</View>;

  return (
    <GlassView colorScheme="light" glassEffectStyle="regular" style={{ borderRadius: radius.md }}>
      {logo}
    </GlassView>
  );
}
