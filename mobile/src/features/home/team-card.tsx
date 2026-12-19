import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import { InitialsTile } from '@/components/ui/initials-tile';
import { radius, size } from '@/constants/theme';
import type { PublicTrainer } from '@/features/public-content/public-views';

type TeamCardProps = { member: PublicTrainer; onPress: () => void; width: number };

/** A portrait card: the photo (or initials), the name and the role. */
export function TeamCard({ member, onPress, width }: TeamCardProps) {
  const { name, role } = member;
  const photo = { width: '100%' as const, height: size.teamPhoto, borderRadius: radius.card };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}. ${role}`}
      onPress={onPress}
      className="gap-sm active:opacity-70"
      style={{ width }}
    >
      {member.photo ? (
        <Image
          source={member.photo}
          contentFit="cover"
          transition={200}
          style={photo}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <InitialsTile
          name={name}
          size="100%"
          height={size.teamPhoto}
          corner={radius.card}
          textClassName="font-display text-number"
        />
      )}
      <View className="gap-xs">
        <Text className="text-label text-foreground" numberOfLines={2}>
          {name}
        </Text>
        <Text className="text-caption text-muted" numberOfLines={1}>
          {role}
        </Text>
      </View>
    </Pressable>
  );
}
