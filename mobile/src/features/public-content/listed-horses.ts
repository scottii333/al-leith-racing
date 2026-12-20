import { useMemo } from 'react';

import type { PublicWin } from '@/features/public-content/public-views';
import { usePublicContent } from '@/features/public-content/use-public-content';
import { useContent } from '@/lib/content/use-content';
import type { Content } from '@/lib/content/types';
import type { StableHorse } from '@/lib/data/stable-horses';

/**
 * The stable's listed horses for owners and the admin, from the public content: each horse once,
 * with the Team trainers who have it and the wins it won (newest first), in one language.
 */
export function buildListedHorses(content: Content, wins: readonly PublicWin[]): StableHorse[] {
  const byWin = new Map(wins.map((win) => [win.key, win]));
  const known = new Map(content.horses.map((horse) => [horse.id, horse]));
  const trainersOf = new Map<string, string[]>();
  for (const trainer of content.trainers) {
    for (const id of trainer.horseIds) {
      trainersOf.set(id, [...(trainersOf.get(id) ?? []), trainer.slug]);
    }
  }
  return [...trainersOf].flatMap(([id, trainers]) => {
    const horse = known.get(id);
    if (!horse) return [];
    const horseWins = content.wins
      .filter((win) => win.horseId === id)
      .flatMap((win) => byWin.get(win.slug) ?? [])
      .map(({ key, isoDate, grade, race, photo }) => ({ key, isoDate, grade, race, photo }));
    return [
      {
        key: horse.slug,
        name: horse.name,
        bredIn: horse.bredIn,
        trainers,
        details: {},
        wins: horseWins,
      },
    ];
  });
}

/** The listed horses in the app's language, ready at once from the copy inside the app. */
export function useListedHorses(): readonly StableHorse[] {
  const { content } = useContent();
  const { wins } = usePublicContent();
  return useMemo(() => buildListedHorses(content, wins), [content, wins]);
}

/** A Team page trainer's name from their address, in the app's language. */
export function useTrainerName(): (slug: string) => string {
  const { team } = usePublicContent();
  return useMemo(() => {
    const names = new Map(team.map((member) => [member.key, member.name]));
    return (slug) => names.get(slug) ?? slug;
  }, [team]);
}
