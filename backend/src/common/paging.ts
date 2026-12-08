import { z } from 'zod';

// At most 50 items per page keeps every answer small and fast on a phone.
export const limitSchema = z.coerce.number().int().min(1).max(50).default(20);

export type Page<T> = { items: T[]; next: string | null };

// The query asks for one row more than the page: if it arrives, there is a next page.
export function toPage<T>(
  rows: T[],
  limit: number,
  cursorOf: (last: T) => string,
): Page<T> {
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  return { items, next: rows.length > limit && last ? cursorOf(last) : null };
}

// For lists ordered by id: UUIDv7 ids follow time, so the last id seen is where the next page starts.
export const pageAfterIdSchema = z.object({
  limit: limitSchema,
  after: z.uuid().optional(),
});
export type PageAfterId = z.infer<typeof pageAfterIdSchema>;
