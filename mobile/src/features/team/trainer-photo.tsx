import { Image } from 'expo-image';
import { InitialsAvatar } from '@/components/ui/initials-avatar';
import { radius } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import type { TeamMember } from '@/lib/data/team';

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
      <InitialsAvatar
        name={name}
        size={size}
        height={height}
        corner={corner}
        textClassName="font-display text-section"
      />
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
