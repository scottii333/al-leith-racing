// A public address is made by the server from the name, never typed, so one cannot be made up to point somewhere else.
export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const SLUG_MAX = 80;
const BASE_MAX = 70;
const FALLBACK = 'item';

// Accents come off and everything else becomes a hyphen. Arabic has no letters here, so it falls back to a plain word.
export function slugBase(text: string, fallback = FALLBACK): string {
  const base = text
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, BASE_MAX)
    .replace(/-+$/g, '');
  return base || fallback;
}

// Attempt 1 is the plain base; later attempts add a number, so an insert can try again after a unique clash.
export function slugCandidate(base: string, attempt: number): string {
  if (attempt <= 1) return base;
  const suffix = `-${attempt}`;
  return `${base.slice(0, SLUG_MAX - suffix.length).replace(/-+$/g, '')}${suffix}`;
}

// For tests and previews: the first candidate not already used. Real saves still insert and catch the unique error.
export function uniqueSlug(base: string, taken: ReadonlySet<string>): string {
  for (let attempt = 1; ; attempt += 1) {
    const slug = slugCandidate(base, attempt);
    if (!taken.has(slug)) return slug;
  }
}
