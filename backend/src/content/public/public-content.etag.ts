import { createHash } from 'node:crypto';

// Raised whenever the shape of the public answer changes, so a phone holding an older shape asks again.
export const CONTENT_SCHEMA_VERSION = 1;

// The tag is made from what changed in the database, never from the photo links, which are new on every build.
export function contentTag(latestUpdate: string, rows: number): string {
  const hash = createHash('sha256')
    .update(`${latestUpdate}|${rows}|${CONTENT_SCHEMA_VERSION}`)
    .digest('hex');
  return `"${hash.slice(0, 32)}"`;
}

// If-None-Match may hold several tags, weak ones (W/) and "*"; the answer is unchanged when any of them is ours.
export function sameTag(header: string | undefined, tag: string): boolean {
  if (!header) return false;
  return header
    .split(',')
    .map((part) => part.trim().replace(/^W\//, ''))
    .some((part) => part === '*' || part === tag);
}
