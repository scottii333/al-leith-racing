import type { ServerHorse } from '@/lib/api/horses';
import type { TrainerAccount } from '@/lib/api/trainer-accounts';
import { matchesQuery } from '@/lib/search-match';

/** The trainers the search box shows, found by their full name. */
export function filterTrainers(
  trainers: readonly TrainerAccount[],
  query: string,
): TrainerAccount[] {
  return trainers.filter((trainer) => matchesQuery([trainer.name], query));
}

/** How many of these horses the trainer account trains, a shared horse included. */
export function horseCountOf(trainerId: string, horses: readonly ServerHorse[]): number {
  return horses.filter((horse) => horse.trainers.some((trainer) => trainer.id === trainerId))
    .length;
}
