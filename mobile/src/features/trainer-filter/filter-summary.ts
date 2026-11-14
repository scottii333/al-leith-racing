import type { TeamKey } from '@/lib/data/team';

/** The line under the search bar: how many, then what is on, joined by dots ("5 races · Antonio Cintra"). */
export function summaryLine(parts: readonly (string | undefined)[]): string {
  return parts.filter((part) => part !== undefined && part !== '').join(' · ');
}

/**
 * How the chosen trainers read in that line: one by full name, several as a count, and nothing
 * when every trainer is shown.
 */
export function trainersPart(
  trainers: readonly TeamKey[],
  nameOf: (key: TeamKey) => string,
  several: (count: number) => string,
): string | undefined {
  const [only] = trainers;
  if (only === undefined) return undefined;
  return trainers.length === 1 ? nameOf(only) : several(trainers.length);
}
