import { z } from 'zod';

// Lists ordered by a date then an id continue after "2027-01-15_<id>": the last item's date and id.
const DATE_CURSOR =
  /^(\d{4}-\d{2}-\d{2})_([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

// The shape alone lets "2027-99-99" through, and the database would then fail on it.
const isRealDate = (date: string) => z.iso.date().safeParse(date).success;

export const dateCursorSchema = z
  .string()
  .regex(DATE_CURSOR)
  .refine((cursor) => isRealDate(cursor.slice(0, 10)), 'Not a real date');

export function readDateCursor(after: string | undefined) {
  const match = after ? DATE_CURSOR.exec(after) : null;
  return match && isRealDate(match[1]!)
    ? { date: match[1]!, id: match[2]! }
    : undefined;
}

export const writeDateCursor = (date: string, id: string) => `${date}_${id}`;
