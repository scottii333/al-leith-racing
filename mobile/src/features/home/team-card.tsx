import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import { radius, size } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import type { TeamMember } from '@/lib/data/team';

/** The first letters of a name, shown in place of a missing portrait (as the website does). */
export function initials(name: string): string {
  return name
    .split(' ')
    .filter((word) => /^\p{Lu}/u.test(word))
    .map((word) => word[0])
    .slice(0, 2)
    .join('');
}

type TeamCardProps = { member: TeamMember; onPress: () => void; width?: number };

/** A portrait card: the photo (or initials), the name and the role. */
export function TeamCard({ member, onPress, width }: TeamCardProps) {
  const { t } = useTranslation();
  const name = t(`team.members.${member.key}.name`);
  const role = t(`team.members.${member.key}.role`);
  const photo = { width: '100%' as const, height: size.teamPhoto, borderRadius: radius.card };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}. ${role}`}
      onPress={onPress}
      className="gap-sm active:opacity-70"
      style={width ? { width } : { flex: 1 }}
    >
      {member.photo ? (
        <Image
          source={member.photo}
          contentFit="cover"
          style={photo}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View className="items-center justify-center bg-primary" style={photo}>
          <Text className="font-display text-number text-on-primary">{initials(name)}</Text>
        </View>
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
