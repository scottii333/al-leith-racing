import { z } from 'zod';
import { dateCursorSchema } from '../common/date-cursor.js';
import { limitSchema } from '../common/paging.js';

export const listWinsSchema = z.object({
  limit: limitSchema,
  after: dateCursorSchema.optional(),
});
export type ListWins = z.infer<typeof listWinsSchema>;

export const winSlugSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  .max(80);
