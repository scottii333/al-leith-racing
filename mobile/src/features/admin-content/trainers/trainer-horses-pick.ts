import type { PickableHorse } from '@/lib/api/admin-content-trainers-horses';
import { matchesQuery } from '@/lib/search-match';

/** The most horses one trainer can have (content-api.md, section 5). */
export const MAX_TRAINER_HORSES = 60;

/**
 * The horses in the order the picker lists them: the trainer's own first, in their order, then the
 * rest A to Z. It is made once when the picker opens, so rows do not jump while ticking.
 */
export function pickerOrder(
  horses: readonly PickableHorse[],
  chosen: readonly string[],
): PickableHorse[] {
  const byId = new Map(horses.map((horse) => [horse.id, horse]));
  const own = chosen.flatMap((id) => byId.get(id) ?? []);
  const ownIds = new Set(own.map((horse) => horse.id));
  return [...own, ...horses.filter((horse) => !ownIds.has(horse.id))];
}

/** The horse's name with the country it was bred in after it, as the canvas draws it: "Al Aseel (USA)". */
export function horseLabel(horse: PickableHorse): string {
  return horse.bredIn ? `${horse.name} (${horse.bredIn})` : horse.name;
}

/** The horses that match the words typed. */
export function matchHorses(horses: readonly PickableHorse[], query: string): PickableHorse[] {
  return horses.filter((horse) => matchesQuery([horse.name], query));
}

/** One horse ticked or unticked: a new one goes last, so the trainer's order is kept. A full list takes no more. */
export function toggleHorse(chosen: readonly string[], id: string): string[] {
  if (chosen.includes(id)) return chosen.filter((other) => other !== id);
  return chosen.length >= MAX_TRAINER_HORSES ? [...chosen] : [...chosen, id];
}
