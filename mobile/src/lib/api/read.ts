/** Readers for our API's answers, which are not trusted until their shape is checked. */

/** An object's fields, or nothing when the value is not an object. */
export const record = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined;

/** Text with something in it, or nothing. */
export const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined;

/** A whole number, or nothing. */
export const wholeNumber = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isInteger(value) ? value : undefined;

// The same rule as our server's id check (Zod 4 `z.uuid()`), so an id it would refuse is never sent.
const UUID =
  /^([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/i;

/** An id of the shape our server makes, or nothing. Ids from links and answers are untrusted. */
export const uuid = (value: unknown): string | undefined =>
  typeof value === 'string' && UUID.test(value) ? value : undefined;

/** The known value that equals `value`, or nothing: an answer's word is only trusted if we know it. */
export const oneOf = <T extends string>(known: readonly T[], value: unknown): T | undefined =>
  known.find((item) => item === value);

/** A moment written as text that can be read as a date, or nothing. */
export const moment = (value: unknown): string | undefined => {
  const written = text(value);
  return written && !Number.isNaN(Date.parse(written)) ? written : undefined;
};
