import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';

import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { radius, size } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import type { TeamMember } from '@/lib/data/team';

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
          transition={200}
          style={photo}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <InitialsAvatar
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
