import { z } from 'zod';
import { limitSchema } from '../common/paging.js';
import { uaeToday } from '../common/uae-date.js';

// R7: the same limits as the app (mobile/src/lib/data/trainer-races.ts) and the database.
const text = (max: number) => z.string().trim().min(1).max(max);

export const createRaceEntrySchema = z.object({
  horseId: z.uuid(),
  raceName: text(120),
  racecourse: text(80),
  raceDate: z.iso
    .date()
    .refine((date) => date >= uaeToday(), 'The date is in the past'),
  startTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use hours and minutes, like 19:30')
    .optional(),
  metres: z.number().int().min(800).max(7200).optional(),
  raceClass: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((value) => value || undefined),
});
export type CreateRaceEntry = z.infer<typeof createRaceEntrySchema>;

// The next page starts after this race: its date and id, as "2027-01-15_<id>".
const CURSOR =
  /^(\d{4}-\d{2}-\d{2})_([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

export const listRaceEntriesSchema = z.object({
  limit: limitSchema,
  after: z.string().regex(CURSOR).optional(),
  // R8: owners and the admin may tick trainers; a repeated ?trainerId= arrives as a list.
  trainerId: z
    .preprocess(
      (value) => (value === undefined ? undefined : [value].flat()),
      z.array(z.uuid()).max(20),
    )
    .optional(),
});
export type ListRaceEntries = z.infer<typeof listRaceEntriesSchema>;

export function readCursor(after: string | undefined) {
  const match = after ? CURSOR.exec(after) : null;
  return match ? { raceDate: match[1]!, id: match[2]! } : undefined;
}
