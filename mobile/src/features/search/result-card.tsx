import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassChip } from '@/components/ui/glass-chip';
import { SwirlCover } from '@/components/ui/swirl-cover';
import { radius } from '@/constants/theme';
import { tileCircle } from '@/features/horses/horse-circles';
import type { PublicTrainer, PublicWin } from '@/features/public-content/public-views';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { useTranslation } from '@/i18n';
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

function WinCard({ win, width }: { win: PublicWin; width: number }) {
  const { t, language } = useTranslation();
  return (
    <>
      <View className="overflow-hidden rounded-card bg-tint" style={{ width, height: width }}>
        {win.photo ? (
          <Image
            source={win.photo}
            alt={win.alt}
            contentFit="cover"
            contentPosition={win.focus ?? 'center'}
            transition={200}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <SwirlCover circle={tileCircle(width)} />
        )}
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
        {win.race}
      </Text>
      <Text className="text-caption text-muted" numberOfLines={2}>
        {`${win.venue} · ${formatDate(win.isoDate, language)}`}
      </Text>
    </>
  );
}

function TrainerCard({ member, width }: { member: PublicTrainer; width: number }) {
  const { t } = useTranslation();
  return (
    <>
      <View>
        <TrainerPhoto member={member} size={width} corner={radius.card} />
        <View className="absolute p-sm">
          <GlassChip label={t('tabs.team')} />
        </View>
      </View>
      <Text className="text-label font-semibold text-foreground" numberOfLines={1}>
        {member.name}
      </Text>
      {member.knownFor ? (
        <Text className="text-caption text-foreground" numberOfLines={2}>
          {t('team.trains', { horse: member.knownFor })}
        </Text>
      ) : null}
      <Text className="text-caption text-muted" numberOfLines={1}>
        {member.role}
      </Text>
    </>
  );
}
