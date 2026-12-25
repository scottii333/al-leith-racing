import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size, spacing } from '@/constants/theme';
import { reloadTogether, usePullRefresh } from '@/hooks/use-pull-refresh';
import { useListedHorses } from '@/features/public-content/listed-horses';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { toStableHorse, useHorses } from '@/lib/api/horses';
import { useRefreshHorseWins } from '@/lib/api/refresh-lists';
import { mayView, ownsAsTrainer, seesAllTrainers, useSession } from '@/lib/session';

import { HorsePage } from './horse-page';
import { horsePageChoice, type HorsePageChoice } from './horse-view';
import { useHorseView } from './use-horse-view';

type HorseScreenProps = { horseKey: string | undefined };

/**
 * One horse, opened as /members/horse/<key>, from our server. Owners and the admin also reach the
 * Trainers tab's listed horses, so for them a key our server does not know may be one of those.
 */
export function HorseScreen({ horseKey }: HorseScreenProps) {
  const session = useSession();
  const listed = session !== undefined && seesAllTrainers(session);
  return <ServerHorsePage horseKey={horseKey} listed={listed} />;
}

function NotFound() {
  const { t } = useTranslation();
  return (
    <ScreenPlaceholder
      title={t('members.tabs.horses')}
      message={t('horses.notFound')}
      icon="horse"
      back={{ label: t('profile.back'), fallback: '/members/(horses)/horses' }}
    />
  );
}

/** A horse of the stable's list, for owners and the admin. The key comes from a link, so it is checked. */
function useListedHorse(horseKey: string | undefined, listed: boolean) {
  const session = useSession();
  const horses = useListedHorses();
  const found = listed ? horses.find((horse) => horse.key === horseKey) : undefined;
  return found && mayView(session, found.trainers) ? found : undefined;
}

/**
 * Our server lists only the horses this person may see, so another trainer's horse is simply not
 * found for a trainer (rule R3).
 */
function ServerHorsePage({ horseKey, listed }: HorseScreenProps & { listed: boolean }) {
  const server = useHorses();
  const slow = useSlowWait(server.waiting);
  const view = useHorseView({ horses: server.horses, key: horseKey, slow, failed: server.failed });
  const found = view.show === 'page' ? view.horse : undefined;
  // The horse and its Record are two lists; the Record is asked again only when it is on screen.
  const refreshWins = useRefreshHorseWins(found?.key ?? horseKey);
  const pull = usePullRefresh(reloadTogether([server.reload, refreshWins]), server.failed);
  const horse = found ? toStableHorse(found) : undefined;
  const choice = horsePageChoice(view, horse, useListedHorse(horseKey, listed));
  const session = useSession();
  // Only the trainer who added the horse changes it; our server checks again.
  const own = found?.addedBy !== undefined && ownsAsTrainer(session, found.addedBy);

  if (choice.show === 'horse') return <HorsePage horse={choice.horse} pull={pull} own={own} />;
  if (choice.show === 'not-found') return <NotFound />;
  return <HorseNotLoaded show={choice.show} onRetry={server.reload} />;
}

type HorseNotLoadedProps = {
  show: Exclude<HorsePageChoice<unknown>['show'], 'horse' | 'not-found'>;
  onRetry: () => unknown;
};

/** The page before the horse is known: Back always, then the photo's shape, or the problem with Try again. */
function HorseNotLoaded({ show, onRetry }: HorseNotLoadedProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-1 gap-md bg-background px-md"
      style={{ paddingTop: insets.top + spacing.sm }}
    >
      <PageHeader
        title={t('members.tabs.horses')}
        backLabel={t('profile.back')}
        fallback="/members/(horses)/horses"
      />
      {show === 'shimmer' ? (
        <Skeleton>
          <View className="overflow-hidden rounded-hero" style={{ height: size.heroCard }}>
            <SkeletonBlock className="h-full w-full" />
          </View>
        </Skeleton>
      ) : null}
      {show === 'problem' ? <LoadProblem title={t('horses.cantLoad')} onRetry={onRetry} /> : null}
    </View>
  );
}
