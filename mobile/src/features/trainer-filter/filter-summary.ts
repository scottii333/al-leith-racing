/** The line under the search bar: how many, then what is on, joined by dots ("5 races · Antonio Cintra"). */
export function summaryLine(parts: readonly (string | undefined)[]): string {
  return parts.filter((part) => part !== undefined && part !== '').join(' · ');
}

type ListState = {
  /** The first answer is in and shown. */
  loaded: boolean;
  /** The load failed and there is nothing saved to show. */
  failed: boolean;
  count: number;
};

/**
 * The whole line of a list. With nothing to show (none yet, no match, or a failed load) it is the
 * zero word alone, as the canvas draws it; while loading the count is left out.
 */
export function listSummary(
  state: ListState,
  words: { count: string; zero: string },
  rest: readonly (string | undefined)[],
): string {
  const nothing = state.loaded ? state.count === 0 : state.failed;
  if (nothing) return words.zero;
  return summaryLine([state.loaded ? words.count : undefined, ...rest]);
}

/**
 * How the chosen trainers read in that line: one by full name, several as a count, and nothing
 * when every trainer is shown.
 */
export function trainersPart<Key extends string>(
  trainers: readonly Key[],
  nameOf: (key: Key) => string,
  several: (count: number) => string,
): string | undefined {
  const [only] = trainers;
  if (only === undefined) return undefined;
  return trainers.length === 1 ? nameOf(only) : several(trainers.length);
}
