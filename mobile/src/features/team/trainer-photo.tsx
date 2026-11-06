import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { radius } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import type { TeamMember } from '@/lib/data/team';
import { initials } from '@/lib/initials';

type TrainerPhotoProps = { member: TeamMember; size: number; height?: number; corner?: number };

/** A trainer's portrait, or their initials on navy when there is no portrait yet. */
export function TrainerPhoto({
  member,
  size,
  height = size,
  corner = radius.lg,
}: TrainerPhotoProps) {
  const { t } = useTranslation();
  const name = t(`team.members.${member.key}.name`);
  const box = { width: size, height, borderRadius: corner };

  if (!member.photo) {
    return (
      <View className="items-center justify-center bg-primary" style={box}>
        <Text className="font-display text-section text-on-primary">{initials(name)}</Text>
      </View>
    );
  }
  return (
    <Image
      source={member.photo}
      contentFit="cover"
      contentPosition="top"
      style={box}
      accessibilityIgnoresInvertColors
    />
  );
}
