import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useTranslation } from '@/i18n';
import { getTeam } from '@/lib/data/team';
import { getAllWins } from '@/lib/data/wins';

import { QuickPickChip } from './quick-pick-chip';
import { getQuickPicks, type QuickPick } from './quick-picks';

type QuickPicksViewProps = { onPick: (words: string) => void };

/** What Search shows before typing: horses, trainers and places to tap (option A, approved 2026-12-15). */
export function QuickPicksView({ onPick }: QuickPicksViewProps) {
  const { t } = useTranslation();
  const picks = useMemo(
    () =>
      getQuickPicks(getAllWins(), getTeam(), {
        venue: (win) => t(`wins.${win.key}.venue`),
        trainerName: (member) => t(`team.members.${member.key}.name`),
      }),
    [t],
  );

  return (
    <View className="gap-lg">
      <Section title={t('members.tabs.horses')} picks={picks.horses} onPick={onPick} />
      <Section title={t('members.tabs.trainers')} picks={picks.trainers} onPick={onPick} />
      <Section title={t('search.places')} picks={picks.places} onPick={onPick} />
    </View>
  );
}

type SectionProps = { title: string; picks: readonly QuickPick[]; onPick: (words: string) => void };

function Section({ title, picks, onPick }: SectionProps) {
  if (picks.length === 0) return null;
  return (
    <View className="gap-sm">
      <Text accessibilityRole="header" className="text-label font-semibold text-muted">
        {title}
      </Text>
      {/* Chips wrap onto more lines rather than scroll sideways, so every pick is in view. */}
      <View className="flex-row flex-wrap gap-sm">
        {picks.map((pick) => (
          <QuickPickChip key={pick.words} pick={pick} onPress={onPick} />
        ))}
      </View>
    </View>
  );
}
