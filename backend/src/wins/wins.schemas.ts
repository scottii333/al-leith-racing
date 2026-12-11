import { z } from 'zod';
import { dateCursorSchema } from '../common/date-cursor.js';
import { limitSchema } from '../common/paging.js';
import { uaeToday } from '../common/uae-date.js';

const words = (max: number) => z.string().trim().min(1).max(max);

// R16: a pair of words is given in both languages or left out in both.
const bothOrNeither =
  (en: string, ar: string) => (win: Record<string, unknown>) =>
    (win[en] === undefined) === (win[ar] === undefined);

// R15: facts only, exactly as the race records give them; the database repeats these limits.
export const createWinSchema = z
  .object({
    slug: z
      .string()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      .max(80),
    horseId: z.uuid(),
    trainerIds: z.array(z.uuid()).max(5).default([]),
    raceDate: z.iso
      .date()
      .refine((date) => date <= uaeToday(), 'A win cannot be in the future'),
    country: z.enum(['uae', 'uk', 'france', 'morocco']),
    grade: z.enum(['G1', 'G2', 'G3']).optional(),
    surface: z.enum(['turf', 'dirt', 'all_weather']).optional(),
    winningTime: z
      .string()
      .regex(/^([0-9]:)?[0-5]?[0-9]\.[0-9]{1,2}$/, 'Write it like 1:12.90')
      .optional(),
    raceNameEn: words(120),
    raceNameAr: words(120),
    racecourseEn: words(80),
    racecourseAr: words(80),
    categoryEn: words(80),
    categoryAr: words(80),
    distanceEn: words(40).optional(),
    distanceAr: words(40).optional(),
    jockeyEn: words(80).optional(),
    jockeyAr: words(80).optional(),
    reportEn: words(2000),
    reportAr: words(2000),
    photoAltEn: words(300).optional(),
    photoAltAr: words(300).optional(),
  })
  .refine(
    bothOrNeither('distanceEn', 'distanceAr'),
    'Give the distance in both languages',
  )
  .refine(
    bothOrNeither('jockeyEn', 'jockeyAr'),
    'Give the jockey in both languages',
  )
  .refine(
    bothOrNeither('photoAltEn', 'photoAltAr'),
    'Describe the photo in both languages',
  );
export type CreateWin = z.infer<typeof createWinSchema>;

export const listWinsSchema = z.object({
  limit: limitSchema,
  after: dateCursorSchema.optional(),
});
export type ListWins = z.infer<typeof listWinsSchema>;

export const winSlugSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  .max(80);
