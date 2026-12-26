import { Text, View } from 'react-native';

import { Eyebrow } from '@/components/ui/eyebrow';
import { radius, size } from '@/constants/theme';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTranslation } from '@/i18n';
import type { PublicTrainer } from '@/features/public-content/public-views';

type TrainerDetailsProps = { member: PublicTrainer; width: number };

/** A trainer in full: portrait, name, role, a short bio when they have one, and their horses. */
export function TrainerDetails({ member, width }: TrainerDetailsProps) {
  const { t } = useTranslation();
  const { name, bio, horses } = member;

  return (
    <View className="gap-lg">
      <TrainerPhoto member={member} size={width} height={size.sheetPhoto} corner={radius.hero} />
      <View className="gap-xs">
        <Text accessibilityRole="header" className="font-display text-hero text-foreground">
          {name}
        </Text>
        <Text className="text-label text-muted">{member.role}</Text>
      </View>
      {bio ? <Text className="text-body text-foreground">{bio}</Text> : null}
      <View className="gap-compact">
        <Eyebrow spacing="wider" className="text-eyebrow text-muted">
          {`${t('team.horsesWith', { name })} · ${horses.length}`}
        </Eyebrow>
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
                  <Text className="text-eyebrow text-on-gold">{t('horseWins.levelsShort.G1')}</Text>
                </View>
              ) : null}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
