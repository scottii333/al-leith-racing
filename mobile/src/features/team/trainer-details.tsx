import { Text, View } from 'react-native';

import { radius, size } from '@/constants/theme';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTranslation } from '@/i18n';
import type { TeamMember } from '@/lib/data/team';
import { horsesOf } from '@/lib/data/team-horses';

type TrainerDetailsProps = { member: TeamMember; width: number };

/** A trainer in full: portrait, name, role, a short bio when they have one, and their horses. */
export function TrainerDetails({ member, width }: TrainerDetailsProps) {
  const { t, tIfPresent } = useTranslation();
  const name = t(`team.members.${member.key}.name`);
  const bio = tIfPresent(`team.members.${member.key}.bio`);
  const horses = horsesOf(member.key);

  return (
    <View className="gap-lg">
      <TrainerPhoto member={member} size={width} height={size.sheetPhoto} corner={radius.hero} />
      <View className="gap-xs">
        <Text accessibilityRole="header" className="font-display text-hero text-foreground">
          {name}
        </Text>
        <Text className="text-label text-muted">{t(`team.members.${member.key}.role`)}</Text>
      </View>
      {bio ? <Text className="text-body text-foreground">{bio}</Text> : null}
      <View className="gap-compact">
        <Text className="text-eyebrow uppercase tracking-wider text-muted">
          {`${t('team.horsesWith', { name })} · ${horses.length}`}
        </Text>
        <View className="flex-row flex-wrap gap-sm">
          {horses.map((horse) => (
            <View
              key={horse.name}
              accessible
              accessibilityLabel={
                horse.groupOneWinner ? `${horse.name}, ${t('team.groupOne')}` : horse.name
              }
              className="flex-row items-center gap-xs rounded-full border border-hairline bg-surface px-compact py-sm"
            >
              <Text className="text-caption text-foreground">{horse.name}</Text>
              {horse.groupOneWinner ? (
                <View className="rounded-full bg-gold px-sm">
                  <Text className="text-eyebrow text-on-gold">G1</Text>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
