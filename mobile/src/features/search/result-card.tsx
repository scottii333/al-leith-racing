import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassChip } from '@/components/ui/glass-chip';
import { radius } from '@/constants/theme';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTranslation } from '@/i18n';
import type { TeamMember } from '@/lib/data/team';
import type { Win } from '@/lib/data/wins';
import { formatDate } from '@/lib/format-date';

import type { SearchResult } from './search-results';

type ResultCardProps = { result: SearchResult; width: number; onPress: () => void };

/** One photo card in the results: a win (horse, race, place and date) or a trainer. */
export function ResultCard({ result, width, onPress }: ResultCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="gap-xs active:opacity-70"
      style={{ width }}
    >
      {result.kind === 'win' ? (
        <WinCard win={result.win} width={width} />
      ) : (
        <TrainerCard member={result.member} width={width} />
      )}
    </Pressable>
  );
}

function WinCard({ win, width }: { win: Win; width: number }) {
  const { t, language } = useTranslation();
  return (
    <>
      <View className="overflow-hidden rounded-card bg-tint" style={{ width, height: width }}>
        <Image
          source={win.photo}
          alt={t(`wins.${win.key}.alt`)}
          contentFit="cover"
          contentPosition={win.focus ?? 'center'}
          transition={200}
          style={StyleSheet.absoluteFill}
        />
        {win.grade ? (
          <View className="p-sm">
            <GlassChip
              label={t(`report.grades.${win.grade}`)}
              tone={win.grade === 'G1' ? 'gold' : 'glass'}
            />
          </View>
        ) : null}
      </View>
      <Text className="text-label font-semibold text-foreground" numberOfLines={1}>
        {win.horse}
      </Text>
      <Text className="text-caption text-foreground" numberOfLines={2}>
        {t(`wins.${win.key}.race`)}
      </Text>
      <Text className="text-caption text-muted" numberOfLines={2}>
        {`${t(`wins.${win.key}.venue`)} · ${formatDate(win.isoDate, language)}`}
      </Text>
    </>
  );
}

function TrainerCard({ member, width }: { member: TeamMember; width: number }) {
  const { t } = useTranslation();
  return (
    <>
      <View>
        <TrainerPhoto
          member={{
            name: t(`team.members.${member.key}.name`),
            photo: member.photo,
            thumb: member.thumb,
          }}
          size={width}
          corner={radius.card}
        />
        <View className="absolute p-sm">
          <GlassChip label={t('tabs.team')} />
        </View>
      </View>
      <Text className="text-label font-semibold text-foreground" numberOfLines={1}>
        {t(`team.members.${member.key}.name`)}
      </Text>
      <Text className="text-caption text-foreground" numberOfLines={2}>
        {t('team.trains', { horse: member.knownFor })}
      </Text>
      <Text className="text-caption text-muted" numberOfLines={1}>
        {t(`team.members.${member.key}.role`)}
      </Text>
    </>
  );
}
