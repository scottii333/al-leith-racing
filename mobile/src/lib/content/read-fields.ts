import { record, text, uuid, wholeNumber } from '@/lib/api/read';

export type Row = Record<string, unknown>;

/** A key made by our server: lower-case words joined by hyphens, as in a page address. */
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const rowOf = (value: unknown): Row => record(value) ?? {};

export const idOf = uuid;

export function slugOf(value: unknown): string | undefined {
  const written = text(value);
  return written && written.length <= 80 && SLUG.test(written) ? written : undefined;
}

/** A real calendar day written `YYYY-MM-DD`, or nothing: `2026-02-31` is not one. */
export function dayOf(value: unknown): string | undefined {
  const written = text(value);
  if (!written || !DAY.test(written)) return undefined;
  const date = new Date(`${written}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(written)
    ? written
    : undefined;
}

/** A whole number from `low` to `high`, or nothing. */
export function countOf(value: unknown, low: number, high: number): number | undefined {
  const number = wholeNumber(value);
  return number !== undefined && number >= low && number <= high ? number : undefined;
}

/** A photo link, kept only when it is secure: a photo comes from the internet. */
export function linkOf(value: unknown): string | undefined {
  const written = text(value);
  return written?.startsWith('https://') ? written : undefined;
}

/** Both languages of one box, or nothing when either is missing: half a pair is never shown. */
export function pairOf(row: Row, name: string): { en: string; ar: string } | undefined {
  const en = text(row[`${name}En`]);
  const ar = text(row[`${name}Ar`]);
  return en && ar ? { en, ar } : undefined;
}
