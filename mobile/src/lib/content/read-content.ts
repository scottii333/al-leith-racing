import { moment } from '@/lib/api/read';
import { countOf, dayOf, rowOf, type Row } from '@/lib/content/read-fields';
import { readHorse, readTrainer } from '@/lib/content/read-people';
import { readWin } from '@/lib/content/read-win';
import type { Content, StableFacts } from '@/lib/content/types';

const TOP = 9_999;

/** The figures of one object, each a whole number within its limit, or nothing when one is not. */
function figuresOf<K extends string>(row: Row, limits: Record<K, number>) {
  const figures = {} as Record<K, number>;
  for (const key of Object.keys(limits) as K[]) {
    const figure = countOf(row[key], 0, limits[key]);
    if (figure === undefined) return undefined;
    figures[key] = figure;
  }
  return figures;
}

/** The stable numbers, or nothing when any figure is missing or out of range. */
export function readStableFacts(value: unknown): StableFacts | undefined {
  const row = rowOf(value);
  const main = figuresOf(row, { horsesTotal: TOP, stables: 999, countries: 99, winsTotal: TOP });
  const uae = figuresOf(rowOf(row.uae), {
    wins: TOP,
    runs: 99_999,
    placings: TOP,
    prizeAed: 2_000_000_000,
  });
  const europe = figuresOf(rowOf(row.europe), { franceWins: TOP, ukWins: TOP, placings: TOP });
  const asOf = dayOf(row.asOf);
  return main && uae && europe && asOf ? { ...main, uae, europe, asOf } : undefined;
}

/** The good rows of a list, or nothing when the value is not a list. */
function rowsOf<T>(value: unknown, read: (row: unknown) => T | undefined): T[] | undefined {
  return Array.isArray(value) ? value.map(read).filter((row) => row !== undefined) : undefined;
}

/**
 * The public answer, or nothing when it is not one. A bad row, or a win whose horse is missing, is
 * left out and never stops the rest (R32).
 */
export function readContent(data: unknown): Content | undefined {
  const answer = rowOf(data);
  const asOf = moment(answer.asOf);
  const trainers = rowsOf(answer.trainers, readTrainer);
  const horses = rowsOf(answer.horses, readHorse);
  const wins = rowsOf(answer.wins, readWin);
  const stableFacts = readStableFacts(answer.stableFacts);
  if (!asOf || !trainers || !horses || !wins || !stableFacts) return undefined;
  const horseIds = new Set(horses.map((horse) => horse.id));
  const trainerIds = new Set(trainers.map((trainer) => trainer.id));
  return {
    asOf,
    trainers: trainers.map((trainer) => ({
      ...trainer,
      horseIds: trainer.horseIds.filter((id) => horseIds.has(id)),
    })),
    horses,
    wins: wins
      .filter((win) => horseIds.has(win.horseId))
      .map((win) => ({ ...win, trainerIds: win.trainerIds.filter((id) => trainerIds.has(id)) })),
    stableFacts,
  };
}
