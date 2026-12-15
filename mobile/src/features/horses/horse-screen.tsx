import { useMemo } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadProblem } from '@/components/ui/load-problem';
import { PageHeader } from '@/components/ui/page-header';
import { ScreenPlaceholder } from '@/components/ui/screen-placeholder';
import { Skeleton, SkeletonBlock } from '@/components/ui/skeleton';
import { size, spacing } from '@/constants/theme';
import { useSlowWait } from '@/hooks/use-slow-wait';
import { useTranslation } from '@/i18n';
import { toStableHorse, useOwnHorses } from '@/lib/api/horses';
import { getHorse } from '@/lib/data/stable-horses';
import { mayView, useSession } from '@/lib/session';

import { HorsePage } from './horse-page';
import { ownHorseView, type OwnHorseView } from './own-horse';

type HorseScreenProps = { horseKey: string | undefined };

/** One horse, opened as /members/horse/<key>. A trainer's comes from our server; others from the stable's list. */
export function HorseScreen({ horseKey }: HorseScreenProps) {
  const session = useSession();
  if (session?.role === 'trainer') return <OwnHorse horseKey={horseKey} />;
  return <ListedHorse horseKey={horseKey} />;
}

function NotFound() {
  const { t } = useTranslation();
  return <ScreenPlaceholder title={t('members.tabs.horses')} message={t('horses.notFound')} />;
}

/** A horse of the stable's list, for owners and the admin. The key comes from a link, so it is checked. */
function ListedHorse({ horseKey }: HorseScreenProps) {
  const session = useSession();
  const found = getHorse(horseKey);
  return found && mayView(session, found.trainers) ? <HorsePage horse={found} /> : <NotFound />;
}

/** A trainer's own horse. Our server lists only their horses, so another trainer's is simply not found (rule R3). */
function OwnHorse({ horseKey }: HorseScreenProps) {
  const server = useOwnHorses();
  const slow = useSlowWait(server.waiting);
  const view = ownHorseView({ horses: server.horses, key: horseKey, slow, failed: server.failed });
  const found = view.show === 'page' ? view.horse : undefined;
  const horse = useMemo(() => (found ? toStableHorse(found) : undefined), [found]);

  if (horse) return <HorsePage horse={horse} />;
  if (view.show === 'not-found') return <NotFound />;
  return <HorseNotLoaded show={view.show} onRetry={server.reload} />;
}

type HorseNotLoadedProps = { show: OwnHorseView['show']; onRetry: () => unknown };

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
        fallback="/members/horses"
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
