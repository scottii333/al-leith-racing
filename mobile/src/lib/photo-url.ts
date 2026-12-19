import { text } from '@/lib/api/read';

/** A photo link from our server, or nothing: a photo comes from the internet, so only a secure link is used. */
export function photoLink(value: unknown): string | undefined {
  const link = text(value);
  return link?.startsWith('https://') ? link : undefined;
}

/**
 * What names a photo in the phone's saved pictures: the link without its signature, which our
 * server renews every hour. A replaced photo has a new file name, so it shows at once.
 */
export function photoCacheKey(link: string): string {
  return link.split(/[?#]/)[0] ?? link;
}

/** True when the same picture is behind both links, whatever their signatures. */
export function samePhoto(a: string | undefined, b: string | undefined): boolean {
  return a !== undefined && b !== undefined && photoCacheKey(a) === photoCacheKey(b);
}

/**
 * The link to draw, or nothing when there is none or that picture already failed to load, so the
 * logo (or initials) stays in its place. A replaced photo is a different picture and is tried again.
 */
export function photoToShow(
  link: string | undefined,
  failedKey: string | undefined,
): string | undefined {
  if (!link) return undefined;
  return failedKey !== undefined && photoCacheKey(link) === failedKey ? undefined : link;
}
