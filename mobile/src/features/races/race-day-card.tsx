import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { GlassChip } from '@/components/ui/glass-chip';
import { size } from '@/constants/theme';
import { FADE_AT_BOTTOM } from '@/features/home/photo-fade';
import { useTranslation } from '@/i18n';
import { isFeatureRace, VENUE_PHOTOS, type RaceDay } from '@/lib/data/race-days';

import { raceCount, raceDayDate, raceDetails, raceTitle } from './race-text';

/** One race day: the racecourse's photo, the date, then each race with its facts. */
export function RaceDayCard({ day }: { day: RaceDay }) {
  const { t, language } = useTranslation();
  const photo = VENUE_PHOTOS[day.venue];

  return (
    <View className="overflow-hidden rounded-card border border-hairline bg-surface">
      <View className="justify-between bg-tint p-compact" style={{ height: size.thumbLarge * 1.5 }}>
        {photo ? (
          <Image
            source={photo}
            alt={t(`races.venueNames.${day.venue}`)}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { experimental_backgroundImage: FADE_AT_BOTTOM }]}
        />
        <GlassChip label={t(`races.venueNames.${day.venue}`)} />
        <View className="flex-row items-end justify-between gap-sm">
          <Text
            accessibilityRole="header"
            className="flex-1 font-display text-section text-hero-text"
          >
            {raceDayDate(day, language, true)}
          </Text>
          <Text className="text-caption text-hero-text">
            {raceCount(day.races.length, language)}
          </Text>
        </View>
      </View>

      <View className="px-compact">
        {day.races.map((race, index) => (
          <View key={`${index}-${race.name ?? race.number}`} className="gap-xs py-compact">
            {index > 0 ? <View className="absolute top-0 h-hair w-full bg-hairline" /> : null}
            <View className="flex-row items-center gap-sm">
              <Text
                className={`shrink text-label text-foreground ${isFeatureRace(race) ? 'font-bold' : 'font-semibold'}`}
              >
                {raceTitle(race, index, language)}
              </Text>
              {race.class === 'G1' ? (
                <View className="rounded-full bg-gold px-sm py-hair">
                  <Text className="text-caption font-semibold text-on-gold">G1</Text>
                </View>
              ) : null}
            </View>
            <Text className="text-caption text-muted">{raceDetails(race, language)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
