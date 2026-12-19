import {
  type ContentTrainer,
  TRAINER_COUNTRIES,
  type TrainerCountry,
} from '@/lib/api/admin-content-trainers';
import { matchesQuery } from '@/lib/search-match';

/** The trainers whose name (either language) or horse matches the words typed; all of them when nothing is typed. */
export function matchTrainers(
  trainers: readonly ContentTrainer[],
  query: string,
): ContentTrainer[] {
  return trainers.filter((trainer) =>
    matchesQuery([trainer.fullName, trainer.fullNameAr, trainer.knownFor ?? ''], query),
  );
}

/** The trainers in the Team page's groups, in its order, keeping the order our server sent; an empty country is left out. */
export function groupByCountry(trainers: readonly ContentTrainer[]) {
  return TRAINER_COUNTRIES.map((country) => ({
    country,
    trainers: trainers.filter((trainer) => trainer.country === country),
  })).filter(({ trainers: inCountry }) => inCountry.length > 0);
}

/** The name the list shows: Arabic in the Arabic app, English otherwise. */
export function shownName(trainer: ContentTrainer, language: 'en' | 'ar'): string {
  return language === 'ar' ? trainer.fullNameAr : trainer.fullName;
}

/** The shown trainers of each country, by place: the ones Reorder moves (a hidden one has no place). */
export type Orders = Record<TrainerCountry, string[]>;

export function ordersOf(trainers: readonly ContentTrainer[]): Orders {
  const orders: Orders = { uae: [], france: [], uk: [] };
  for (const trainer of trainers) if (!trainer.hidden) orders[trainer.country].push(trainer.id);
  return orders;
}

/** One id moved to a new place in its list; a place outside the list is the nearest end. */
export function moveId(ids: readonly string[], id: string, to: number): string[] {
  const from = ids.indexOf(id);
  if (from < 0) return [...ids];
  const rest = ids.filter((other) => other !== id);
  rest.splice(Math.min(Math.max(to, 0), rest.length), 0, id);
  return rest;
}

/** The countries whose order differs from what is saved, in the Team page's order. */
export function changedCountries(current: Orders, saved: Orders): TrainerCountry[] {
  return TRAINER_COUNTRIES.filter((country) => current[country].join() !== saved[country].join());
}
