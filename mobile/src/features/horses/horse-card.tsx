import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { arrowForward } from '@/components/ui/arrow-icons';
import { Icon } from '@/components/ui/icon';
import { palette, radius, withAlpha } from '@/constants/theme';
import { pluralForm } from '@/features/races/race-text';
import { guardLinkPress } from '@/hooks/use-open-screen';
import { useTranslation } from '@/i18n';
import type { StableHorse } from '@/lib/data/stable-horses';

import { trainerNames } from './horse-facts';
import { HorsePhoto } from './horse-photo';

// Shares of the card's height, taken from the canvas card (208.5 tall: circle 98.6, logo 52, top 7).
const CIRCLE_SHARE = 0.473;
const LOGO_SHARE = 0.2494;
const TOP_SHARE = 0.0338;

const ink = palette.light['hero-ink'];
const ARROW = 18;
// The canvas pill: cream, a white edge and a soft shadow (Android draws it from elevation).
const PILL = {
  borderRadius: radius.bar,
  backgroundColor: withAlpha(palette.light['hero-logo-tile'], 0.97),
  borderWidth: 1,
  borderColor: withAlpha(palette.light['hero-button'], 0.9),
  shadowColor: ink,
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.1,
  shadowRadius: 5,
  elevation: 2,
};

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
                <CardBar horse={horse} />
              </View>
            </View>
          </Link.AppleZoom>
        </Pressable>
      </Link.Trigger>
    </Link>
  );
}

/** Name, trainer and wins, always on a solid cream pill (so the name reads on any photo or the swirl). */
function CardBar({ horse }: { horse: StableHorse }) {
  const { t, language } = useTranslation();
  const wins = horse.wins.length;
  const trainer = trainerNames(horse, (key) => t(`team.members.${key}.name`));

  return (
    <View className="flex-row items-center gap-compact px-md py-compact" style={PILL}>
      <View className="flex-1 gap-hair">
        <Text className="font-display text-card-title text-hero-ink" numberOfLines={1}>
          {horse.name}
        </Text>
        <Text className="text-caption text-hero-ink" numberOfLines={1}>
          {wins > 0
            ? `${trainer} · ${t(`horses.wins.${pluralForm(wins, language)}`, { count: String(wins) })}`
            : trainer}
        </Text>
      </View>
      <Icon name={arrowForward()} size={ARROW} color={ink} />
    </View>
  );
}
