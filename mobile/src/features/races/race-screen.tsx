import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadProblem } from '@/components/ui/load-problem';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size, spacing } from '@/constants/theme';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { loadState } from '@/lib/api/load-state';
import { useRace } from '@/lib/api/races';
import { seesAllTrainers, useSession } from '@/lib/session';

import { RaceBack } from './race-back';
import { RacePage } from './race-page';

/**
 * One race, opened as /members/race/<id> from a race card or a notification. Our server answers only
 * the races this person may see, so another trainer's race is simply not found (rule R3).
 */
export function RaceScreen({ raceId }: { raceId: string | undefined }) {
  const session = useSession();
  const { race, waiting, failed, reload } = useRace(raceId);
  const slow = useSlowWait(waiting);
  const state = loadState({ loaded: race !== undefined, slow, failed });

  if (state === 'ready' && race) {
    return <RacePage race={race} showTrainer={session !== undefined && seesAllTrainers(session)} />;
  }
  if (state === 'ready') return <RaceNote kind="not-found" />;
  if (state === 'problem') return <RaceNote kind="problem" onRetry={reload} />;
  return <RaceNote kind={state === 'shimmer' ? 'shimmer' : 'quiet'} />;
}

type RaceNoteProps = {
  kind: 'not-found' | 'problem' | 'shimmer' | 'quiet';
  onRetry?: () => unknown;
};

/** The page before or instead of a race: always Back, then the ticket's shape, the problem, or "not found". */
function RaceNote({ kind, onRetry }: RaceNoteProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-1 gap-md bg-background px-md"
      style={{ paddingTop: insets.top + spacing.sm + size.touch + spacing.md }}
    >
      {kind === 'shimmer' ? (
        <Skeleton>
          <View className="overflow-hidden rounded-hero" style={{ height: size.featureCard }}>
            <SkeletonBlock className="h-full w-full" />
          </View>
        </Skeleton>
      ) : null}
      {kind === 'problem' && onRetry ? (
        <LoadProblem title={t('race.cantLoad')} onRetry={onRetry} />
      ) : null}
      {kind === 'not-found' ? (
        <Text className="text-body text-muted">{t('report.notFound')}</Text>
      ) : null}
      <RaceBack />
    </View>
  );
}
