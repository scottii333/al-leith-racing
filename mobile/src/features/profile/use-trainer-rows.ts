import { useRouter } from 'expo-router';
import { useMemo } from 'react';

import { getAllPosts } from '@/features/post/all-posts';
import { postsBy } from '@/features/members/sample-posts';
import { useTranslation } from '@/i18n';
import { todayIso } from '@/lib/data/race-days';
import { stableHorsesOf, useStableHorses } from '@/lib/data/stable-horses';
import type { TeamKey } from '@/lib/data/team';
import { upcomingRacesOf, useTrainerRaces } from '@/lib/data/trainer-races';

import type { AccountRow } from './member-account-screen';

/** A trainer's Account rows: how many updates, upcoming races and horses, each opening its tab. */
export function useTrainerRows(trainer: TeamKey): AccountRow[] {
  const { t } = useTranslation();
  const router = useRouter();
  const races = useTrainerRaces();
  const horses = useStableHorses();
  return useMemo(
    () => [
      {
        key: 'updates',
        label: t('members.tabs.home'),
        count: postsBy(getAllPosts(), trainer).length,
        onPress: () => router.navigate('/members/home'),
      },
      {
        key: 'races',
        label: t('members.tabs.races'),
        count: upcomingRacesOf(races, trainer, todayIso()).length,
        onPress: () => router.navigate('/members/races'),
      },
      {
        key: 'horses',
        label: t('members.tabs.horses'),
        count: stableHorsesOf(trainer, horses).length,
        onPress: () => router.navigate('/members/horses'),
      },
    ],
    [horses, races, router, t, trainer],
  );
}
