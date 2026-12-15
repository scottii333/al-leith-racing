/** Ticks or unticks one trainer: a Team page key, or an account id where lists come from our server. */
export function toggleTrainer<Key extends string>(chosen: readonly Key[], key: Key): Key[] {
  return chosen.includes(key) ? chosen.filter((item) => item !== key) : [...chosen, key];
}

/**
 * What the filter keeps. Ticking every trainer, or none, both mean "every trainer", which is saved
 * as an empty choice so a trainer added later is not left out.
 */
export function appliedTrainers<Key extends string>(chosen: readonly Key[], total: number): Key[] {
  return chosen.length >= total ? [] : [...chosen];
}
