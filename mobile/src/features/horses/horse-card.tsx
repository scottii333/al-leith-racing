import { GlassView } from 'expo-glass-effect';
import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { arrowForward } from '@/components/ui/arrow-icons';
import { Icon } from '@/components/ui/icon';
import { radius } from '@/constants/theme';
import { LABEL_BACKGROUND } from '@/features/home/photo-fade';
import { pluralForm } from '@/features/races/race-text';
import { useLiquidGlass } from '@/hooks/use-liquid-glass';
import { guardLinkPress } from '@/hooks/use-open-screen';
import { useTheme } from '@/hooks/use-theme';
import { useTranslation } from '@/i18n';
import { horsePhoto, type StableHorse } from '@/lib/data/stable-horses';

import { trainerNames } from './horse-facts';
import { HorsePhoto } from './horse-photo';

// Shares of the card's height, taken from the canvas card (208.5 tall: circle 98.6, logo 52, top 7).
const CIRCLE_SHARE = 0.473;
const LOGO_SHARE = 0.2494;
const TOP_SHARE = 0.0338;

type HorseCardProps = { horse: StableHorse; height: number };

/** A big photo card for one horse, with its name on a glass bar. Opens the horse's page (decision 0025). */
export function HorseCard({ horse, height }: HorseCardProps) {
  const { t } = useTranslation();
  return (
    <Link href={`/members/horse/${horse.key}`} onPress={guardLinkPress} asChild>
      {/* On iPhone (iOS 18+) the card grows into the horse's page; elsewhere the page slides in. */}
      <Link.Trigger>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('horses.open', { horse: horse.name })}
          className="active:opacity-70"
        >
          {/* The zoom wraps the card's insides, not the button, so screen readers still find it. */}
          <Link.AppleZoom>
            <View className="overflow-hidden rounded-hero bg-tint" style={{ height }}>
              <HorsePhoto
                horse={horse}
                logoSize={height * LOGO_SHARE}
                swirl={{ circle: height * CIRCLE_SHARE, top: height * TOP_SHARE }}
              />
              <View className="absolute inset-x-0 bottom-0 p-sm">
                <CardBar horse={horse} onPhoto={horsePhoto(horse) !== undefined} />
              </View>
            </View>
          </Link.AppleZoom>
        </Pressable>
      </Link.Trigger>
    </Link>
  );
}

/** Name, trainer and wins. Liquid Glass on new iPhones; a solid bar elsewhere. */
function CardBar({ horse, onPhoto }: { horse: StableHorse; onPhoto: boolean }) {
  const { t, language } = useTranslation();
  const glass = useLiquidGlass();
  const theme = useTheme();
  const textColor = onPhoto ? 'text-hero-text' : 'text-foreground';
  const wins = horse.wins.length;
  const trainer = trainerNames(horse, (key) => t(`team.members.${key}.name`));

  const content = (
    <View className="flex-row items-center gap-compact px-md py-compact">
      <View className="flex-1 gap-hair">
        <Text className={`font-display text-section ${textColor}`} numberOfLines={1}>
          {horse.name}
        </Text>
        <Text className={`text-caption ${textColor}`} numberOfLines={1}>
          {wins > 0
            ? `${trainer} · ${t(`horses.wins.${pluralForm(wins, language)}`, { count: String(wins) })}`
            : trainer}
        </Text>
      </View>
      <Icon
        name={arrowForward()}
        size={16}
        color={onPhoto ? theme['hero-text'] : theme.foreground}
      />
    </View>
  );

  if (glass) {
    return (
      <GlassView
        glassEffectStyle="regular"
        colorScheme={onPhoto ? 'dark' : 'auto'}
        style={{ borderRadius: radius.card }}
      >
        {content}
      </GlassView>
    );
  }
  return (
    <View
      className={`rounded-card ${onPhoto ? '' : 'bg-surface'}`}
      style={onPhoto ? { backgroundColor: LABEL_BACKGROUND } : undefined}
    >
      {content}
    </View>
  );
}
