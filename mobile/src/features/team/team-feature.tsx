import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassChip } from '@/components/ui/glass-chip';
import { palette, radius, size, withAlpha } from '@/constants/theme';
import type { PublicTrainer } from '@/features/public-content/public-views';
import { useTranslation } from '@/i18n';

const scrim = palette.dark['hero-scrim'];
const FADE = `linear-gradient(to bottom, ${withAlpha(scrim, 0)} 40%, ${withAlpha(scrim, 0.85)} 100%)`;

type TeamFeatureProps = { member: PublicTrainer; onPress: () => void };

/** The big card at the top: the trainer of the stable's Group 1 winner (a fact, not a ranking). */
export function TeamFeature({ member, onPress }: TeamFeatureProps) {
  const { t } = useTranslation();
  const { name } = member;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('team.feature')}. ${name}. ${t('team.featureLine')}`}
      onPress={onPress}
      className="bg-tint active:opacity-70"
      style={{ height: size.featureCard, borderRadius: radius.hero, overflow: 'hidden' }}
    >
      {member.photo ? (
        <Image
          source={member.photo}
          contentFit="cover"
          contentPosition={{ top: '25%' }}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { experimental_backgroundImage: FADE }]}
      />
      <View className="flex-1 justify-end gap-sm p-edge">
        <GlassChip label={t('team.feature')} />
        <Text className="font-display text-section text-hero-text">{name}</Text>
        <Text className="text-caption text-hero-text">{t('team.featureLine')}</Text>
      </View>
    </Pressable>
  );
}
