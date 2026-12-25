import { z } from 'zod';
import type { Member } from '../auth/member.js';
import { safeText } from '../common/safe-text.js';
import { uaeYear } from '../common/uae-date.js';

// R9: the same rule as the app (mobile/src/lib/data/horse-input.ts), checked again because the app is never trusted.
// Accented letters only: the range skips the multiplication and division signs (U+00D7, U+00F7).
export const NAME_LETTERS =
  /^[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF' .-]+$/;
const OLDEST_YEAR_BACK = 25;

// The horse's link is made from its name the same way the app makes it.
export function horseSlug(name: string): string {
  return (
    name
      // Accents come off first, so "Étoile" keeps its "e" (rule R9 allows accented names).
      .normalize('NFD')
      .replace(/\p{Mn}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  );
}

// A horse's name has no digits (R9), so this ending never meets the link of a member's horse (R38).
const REVIEW_LINK_END = '-r1';

export const horseLink = (member: Member, name: string) =>
  horseSlug(name) + (member.isReview ? REVIEW_LINK_END : '');

const horseName = z
  .string()
  .transform((name) => name.trim().replace(/\s+/g, ' '))
  .pipe(
    z
      .string()
      .min(1)
      .max(30)
      .regex(NAME_LETTERS, 'Use letters only')
      .refine((name) => horseSlug(name) !== '', 'Use letters only'),
  );

const foaledYear = z
  .number()
  .int()
  .refine((year) => {
    const thisYear = uaeYear();
    return year <= thisYear && year >= thisYear - OLDEST_YEAR_BACK;
  }, 'Not a real year foaled');

// Decision 0087: a fixed list, repeated as a database check (horses_breed).
export const HORSE_BREEDS = [
  'Thoroughbred',
  'Arabian',
  'Quarter Horse',
  'Other',
] as const;

// A detail the trainer may leave out or clear with null; blank text is refused, not saved.
const detailText = (max: number) => safeText(max).nullish();

export const createHorseSchema = z.object({
  name: horseName,
  bredIn: z.enum(['AE', 'FR', 'GB', 'IRE', 'USA', 'CHI']).optional(),
  sex: z.enum(['colt', 'filly', 'gelding', 'mare', 'horse']).optional(),
  foaledYear: foaledYear.optional(),
  breed: z.enum(HORSE_BREEDS).nullish(),
  colour: detailText(40),
  sire: detailText(80),
  dam: detailText(80),
});
export type CreateHorse = z.infer<typeof createHorseSchema>;

export const horseSlugSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  .max(60);
