import type { Href } from 'expo-router';

/** The horse row's page, or none when the race's horse has no page key, so the row only names it. */
export function horsePageHref(horseSlug: string | undefined): Href | undefined {
  return horseSlug ? `/members/horse/${encodeURIComponent(horseSlug)}` : undefined;
}

/**
 * The trainer row's page: the trainer account's profile (decision 0073). Without an account id the
 * row only names the trainer.
 */
export function trainerProfileHref(trainerId: string | undefined): Href | undefined {
  const id = trainerId?.trim();
  return id ? `/members/member/${encodeURIComponent(id)}` : undefined;
}
