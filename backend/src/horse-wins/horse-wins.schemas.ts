import { z } from 'zod';
import { dateCursorSchema } from '../common/date-cursor.js';
import { limitSchema } from '../common/paging.js';
import { uaeToday } from '../common/uae-date.js';

// Decision 0088: the limits are repeated as database checks (horse_wins_*), since the app is never trusted.
export const HORSE_WINS_MAX = 200;

// The same country codes as a horse's "bred in" (R9), so one list of countries serves both screens.
export const WIN_COUNTRIES = ['AE', 'FR', 'GB', 'IRE', 'USA', 'CHI'] as const;
// The same levels as a race on the calendar (race_day_races).
export const WIN_LEVELS = [
  'G1',
  'G2',
  'G3',
  'listed',
  'maiden',
  'conditions',
  'handicap',
] as const;
export const WIN_SURFACES = ['turf', 'dirt', 'all_weather'] as const;

const required = (max: number) => z.string().trim().min(1).max(max);
// An optional detail may be left out or cleared with null; blank text is refused, not saved.
const optional = (max: number) => required(max).nullish();

export const horseWinSchema = z.object({
  raceName: required(120),
  racecourse: required(80),
  country: z.enum(WIN_COUNTRIES),
  raceDate: z.iso
    .date()
    .refine((date) => date >= '1900-01-01', 'Not a real date')
    .refine((date) => date <= uaeToday(), 'A win cannot be in the future'),
  level: z.enum(WIN_LEVELS).nullish(),
  jockey: optional(80),
  metres: z.number().int().min(800).max(7200).nullish(),
  winningTime: z
    .string()
    .trim()
    .regex(/^([0-9]:)?[0-5]?[0-9]\.[0-9]{1,2}$/, 'Write it like 1:12.90')
    .nullish(),
  margin: optional(40),
  odds: z
    .string()
    .trim()
    .regex(/^[0-9]{1,3}\/[0-9]{1,3}$/, 'Write it like 5/1')
    .nullish(),
  fieldSize: z.number().int().min(2).max(40).nullish(),
  surface: z.enum(WIN_SURFACES).nullish(),
  prize: optional(40),
  report: optional(2000),
});
export type HorseWinInput = z.infer<typeof horseWinSchema>;

export const listHorseWinsSchema = z.object({
  limit: limitSchema,
  after: dateCursorSchema.optional(),
});
export type ListHorseWins = z.infer<typeof listHorseWinsSchema>;
