import { z } from 'zod';
import { dateCursorSchema } from '../common/date-cursor.js';
import { limitSchema } from '../common/paging.js';
import { safeText } from '../common/safe-text.js';
import { uaeToday } from '../common/uae-date.js';

// Ages are "4 and up" or by hemisphere ("2-year-olds in the north, 3 in the south"), as the calendar gives them.
const ages = z.union([
  z.object({ minAge: z.number().int().min(2).max(10), andUp: z.boolean() }),
  z.object({
    northernAge: z.number().int().min(2).max(10),
    southernAge: z.number().int().min(2).max(10),
  }),
]);

const race = z.object({
  number: z.number().int().min(1).max(20).optional(),
  name: safeText(120).optional(),
  breed: z.enum(['thoroughbred', 'arabian']),
  raceClass: z
    .enum(['G1', 'G2', 'G3', 'listed', 'maiden', 'conditions', 'handicap'])
    .optional(),
  band: z
    .string()
    .regex(/^[0-9]{1,3}-[0-9]{1,3}$/, 'Write it like 70-90')
    .refine((band) => {
      const [low, high] = band.split('-').map(Number);
      return low <= high;
    }, 'Write the lower rating first')
    .optional(),
  ages: ages.optional(),
  metres: z.number().int().min(800).max(7200),
  surface: z.enum(['turf', 'dirt']),
  prizeAed: z.number().int().min(0).max(1_000_000_000).optional(),
});
export type RaceInput = z.infer<typeof race>;

export const createRaceDaySchema = z.object({
  raceDate: z.iso
    .date()
    .refine((date) => date >= uaeToday(), 'The date is in the past'),
  venue: z.enum(['meydan', 'jebelali', 'abudhabi', 'alain', 'sharjah']),
  races: z
    .array(race)
    .min(1)
    .max(20)
    .refine((races) => {
      const numbers = races.flatMap((r) => (r.number ? [r.number] : []));
      return new Set(numbers).size === numbers.length;
    }, 'Two races share a number'),
});
export type CreateRaceDay = z.infer<typeof createRaceDaySchema>;

export const listRaceDaysSchema = z.object({
  limit: limitSchema,
  after: dateCursorSchema.optional(),
});
export type ListRaceDays = z.infer<typeof listRaceDaysSchema>;
