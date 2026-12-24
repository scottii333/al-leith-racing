import { Image } from 'expo-image';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Icon, type IconName } from '@/components/ui/icon';
import { radius, size, spacing } from '@/constants/theme';
import { stepsFitSideBySide, stepWidth } from '@/features/game/game-page-fit';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';

const STEPS = [
  {
    key: 'lane',
    icon: 'arrows-sideways',
    photo: require('../../assets/game/step-lane.webp') as number,
  },
  { key: 'jump', icon: 'arrow-up', photo: require('../../assets/game/step-jump.webp') as number },
  {
    key: 'boost',
    icon: 'lightning',
    photo: require('../../assets/game/step-boost.webp') as number,
  },
] as const satisfies readonly { key: string; icon: IconName; photo: number }[];

/** The step's picture with its sign in a white circle; the words beside it say the same. */
function StepPicture({ photo, icon, row }: { photo: number; icon: IconName; row: boolean }) {
  const theme = useTheme();
  return (
    <View
      className="justify-end bg-tint p-sm"
      style={{
        width: row ? size.thumbLarge : '100%',
        height: size.thumbLarge,
        borderRadius: radius.tile,
        overflow: 'hidden',
      }}
    >
      <Image source={photo} alt="" contentFit="cover" style={StyleSheet.absoluteFill} />
      <View className="self-start rounded-full bg-hero-button p-sm">
        <Icon name={icon} size={spacing.md} filled color={theme['hero-button-text']} />
      </View>
    </View>
  );
}

/** The three moves of the race, in the game's own words: side by side, or one per row with large text. */
export function HowToPlay({ width }: { width: number }) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const row = !stepsFitSideBySide({ width, fontScale });

  return (
    <View className="gap-compact">
      <Text accessibilityRole="header" className="font-display text-section text-foreground">
        {t('game.how')}
      </Text>
      <View className={row ? 'gap-md' : 'flex-row gap-compact'}>
        {STEPS.map(({ key, icon, photo }) => (
          <View
            key={key}
            accessible
            className={row ? 'flex-row items-center gap-md' : 'gap-sm'}
            style={row ? undefined : { width: stepWidth(width) }}
          >
            <StepPicture photo={photo} icon={icon} row={row} />
            <View className={row ? 'flex-1 gap-thin' : 'gap-thin'}>
              <Text className="text-label text-foreground">{t(`game.steps.${key}.title`)}</Text>
              <Text className="text-caption text-muted">{t(`game.steps.${key}.note`)}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
