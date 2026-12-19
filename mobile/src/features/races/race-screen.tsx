import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyBlock } from '@/components/ui/empty-block';
import { LoadProblem } from '@/components/ui/load-problem';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size, spacing } from '@/constants/theme';
import { usePullRefresh } from '@/hooks/use-pull-refresh';
import { useSafePadding } from '@/hooks/use-safe-padding';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { useRace } from '@/lib/api/races';
import { ownsAsTrainer, seesAllTrainers, useSession } from '@/lib/session';

import { RaceActions } from './race-actions';
import { RaceBack } from './race-back';
import { raceChoice, type RaceChoice } from './race-choice';
import { RacePage } from './race-page';

/**
 * One race, opened as /members/race/<id> from a race card or a notification. Our server answers only
 * the races this person may see, so another trainer's race is simply not found (rule R3).
 */
export function RaceScreen({ raceId }: { raceId: string | undefined }) {
  const session = useSession();
  const { race, waiting, failed, reload } = useRace(raceId);
  const slow = useSlowWait(waiting);
  const pull = usePullRefresh(reload, failed);
  const choice = raceChoice(race, slow, failed);

  if (choice === 'race' && race) {
    return (
      <>
        <RacePage
          race={race}
          showTrainer={session !== undefined && seesAllTrainers(session)}
          pull={pull}
        />
        {ownsAsTrainer(session, race.trainerId) ? <RaceActions race={race} /> : null}
      </>
    );
  }
  if (choice === 'race') return null;
  return <RaceNote kind={choice} onRetry={reload} />;
}

type RaceNoteProps = { kind: Exclude<RaceChoice, 'race'>; onRetry: () => unknown };

/** The page before or instead of a race: always Back, then the ticket's shape, the problem, or "not found". */
function RaceNote({ kind, onRetry }: RaceNoteProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { paddingLeft, paddingRight } = useSafePadding({ side: spacing.md });
  return (
    <View
      className="flex-1 gap-md bg-background"
      style={{
        paddingTop: insets.top + spacing.sm + size.touch + spacing.md,
        paddingLeft,
        paddingRight,
      }}
    >
      {kind === 'shimmer' ? (
        <Skeleton>
          <View className="overflow-hidden rounded-hero" style={{ height: size.featureCard }}>
            <SkeletonBlock className="h-full w-full" />
          </View>
        </Skeleton>
      ) : null}
      {kind === 'problem' ? <LoadProblem title={t('race.cantLoad')} onRetry={onRetry} /> : null}
      {kind === 'not-found' ? (
        <EmptyBlock icon="flag-checkered" text={t('report.notFound')} muted />
      ) : null}
      <RaceBack />
    </View>
  );
}
